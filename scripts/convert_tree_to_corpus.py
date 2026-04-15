#!/usr/bin/env python3
"""Convert .tree files into tree-sitter corpus files.

The generated files follow the tree-sitter corpus structure:

==================
test name
==================

<source text>
---

The script mirrors the input directory structure under the output directory and
leaves the expected-tree section empty for manual editing later.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT_ROOT = REPO_ROOT / "test_data"
DEFAULT_OUTPUT_ROOT = REPO_ROOT / "test" / "corpus"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Convert .tree files into tree-sitter corpus files while preserving "
            "their directory structure."
        )
    )
    parser.add_argument(
        "input_root",
        nargs="?",
        type=Path,
        default=DEFAULT_INPUT_ROOT,
        help=f"Root directory containing .tree files (default: {DEFAULT_INPUT_ROOT})",
    )
    parser.add_argument(
        "output_root",
        nargs="?",
        type=Path,
        default=DEFAULT_OUTPUT_ROOT,
        help=f"Destination root for corpus files (default: {DEFAULT_OUTPUT_ROOT})",
    )
    parser.add_argument(
        "--output-extension",
        default=".txt",
        help="Extension for generated corpus files (default: .txt)",
    )
    return parser.parse_args()


def normalize_extension(extension: str) -> str:
    if not extension:
        raise ValueError("output extension must not be empty")
    if extension.startswith("."):
        return extension
    return f".{extension}"


def find_tree_files(input_root: Path) -> list[Path]:
    return sorted(path for path in input_root.rglob("*.tree") if path.is_file())


def source_to_output_path(source_path: Path, input_root: Path, output_root: Path, extension: str) -> Path:
    relative_path = source_path.relative_to(input_root)
    return output_root / relative_path.with_suffix(extension)


def choose_separator_suffix(source_text: str) -> str:
    lines = source_text.splitlines()

    def collides(suffix: str) -> bool:
        equals_pattern = re.compile(rf"={{3,}}{re.escape(suffix)}")
        dashes_pattern = re.compile(rf"-{{3,}}{re.escape(suffix)}")
        return any(
            equals_pattern.fullmatch(line) or dashes_pattern.fullmatch(line)
            for line in lines
        )

    if not collides(""):
        return ""

    for width in range(3, 33):
        suffix = "|" * width
        if not collides(suffix):
            return suffix

    raise ValueError("could not find a non-conflicting test separator suffix")


def format_corpus_entry(title: str, source_text: str) -> str:
    suffix = choose_separator_suffix(source_text)
    title_line = "=" * max(16, len(title))
    separator_line = f"---{suffix}"

    if not source_text.endswith("\n"):
        source_text = f"{source_text}\n"

    return (
        f"{title_line}{suffix}\n"
        f"{title}\n"
        f"{title_line}{suffix}\n\n"
        f"{source_text}"
        f"{separator_line}\n"
    )


def convert_file(
    source_path: Path,
    input_root: Path,
    output_root: Path,
    extension: str,
) -> Path:
    relative_path = source_path.relative_to(input_root)
    output_path = source_to_output_path(source_path, input_root, output_root, extension)
    source_text = source_path.read_text(encoding="utf-8")
    corpus_text = format_corpus_entry(relative_path.as_posix(), source_text)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(corpus_text, encoding="utf-8")
    return output_path


def main() -> int:
    args = parse_args()
    input_root = args.input_root.resolve()
    output_root = args.output_root.resolve()
    extension = normalize_extension(args.output_extension)

    if not input_root.exists():
        print(f"input root does not exist: {input_root}", file=sys.stderr)
        return 1

    if not input_root.is_dir():
        print(f"input root is not a directory: {input_root}", file=sys.stderr)
        return 1

    tree_files = find_tree_files(input_root)
    if not tree_files:
        print(f"no .tree files found under {input_root}", file=sys.stderr)
        return 1

    converted_files: list[Path] = []
    for source_path in tree_files:
        converted_files.append(
            convert_file(
                source_path=source_path,
                input_root=input_root,
                output_root=output_root,
                extension=extension,
            )
        )

    print(f"Converted {len(converted_files)} files into {output_root}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

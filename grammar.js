module.exports = grammar({
  name: "forester",

  extras: () => [],

  rules: {
    source_file: ($) => repeat($._item),

    _item: ($) =>
      choice(
        $.paren_group,
        $.bracket_group,
        $.brace_group,
        $.single_quoted,
        $.double_quoted,
        $.escaped_char,
        $.text,
        $.newline
      ),

    paren_group: ($) => seq("(", repeat($._item), ")"),
    bracket_group: ($) => seq("[", repeat($._item), "]"),
    brace_group: ($) => seq("{", repeat($._item), "}"),

    single_quoted: ($) =>
      seq(
        "'",
        repeat(
          choice(
            $.paren_group,
            $.bracket_group,
            $.brace_group,
            $.double_quoted,
            $.escaped_char,
            $.text,
            $.newline
          )
        ),
        "'"
      ),

    double_quoted: ($) =>
      seq(
        "\"",
        repeat(
          choice(
            $.paren_group,
            $.bracket_group,
            $.brace_group,
            $.single_quoted,
            $.escaped_char,
            $.text,
            $.newline
          )
        ),
        "\""
      ),

    escaped_char: () => token(seq("\\", /./)),
    text: () => token(/[^()\[\]{}'"\\\n \t\r]+/),
    newline: () => "\n",
  },
});

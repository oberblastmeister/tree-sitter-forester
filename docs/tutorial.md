# Forester Syntax Tutorial

This document is a beginner-oriented introduction to the concrete syntax of
Forester source files. It focuses on the language accepted by the parser in
this repository, based on `spec/Grammar.mly` and `spec/Lexer.mll`.

Forester looks a bit like TeX or LaTeX:

- Plain text is written directly.
- Commands start with a backslash, like `\title` or `\p`.
- Curly braces, square brackets, and parentheses group content.
- Many commands take their arguments in braces.

The quickest way to get a feel for the language is to look at a small file:

```forester
\title{My first tree}
\author{alice}
\date{2026-04-15}

\p{This is a paragraph in Forester.}

\p{Commands can appear inside text, like \em{emphasis}.}
```

## 1. Plain text and commands

Forester source is a stream of:

- plain text
- whitespace
- commands
- grouped expressions

Plain text is any run of characters that does not contain one of the syntax
characters used by the lexer:

- space or tab
- newline
- `%`
- `#`
- `\`
- `{ }`
- `[ ]`
- `( )`

So in this example:

```forester
\p{Hello, \em{world}!}
```

the parser sees:

- a command `\p`
- a brace-delimited argument
- inside that argument:
  - the text `Hello,`
  - whitespace
  - another command `\em`
  - another brace-delimited argument containing `world`
  - the text `!`

## 2. Identifiers and hierarchical names

Most commands are identifiers introduced with `\`.

Examples:

```forester
\title
\p
\transclude
\rel/in-host
\self/super
```

Forester identifiers can be hierarchical, with `/` separating path segments:

```forester
\foo/bar/baz
```

This matters for namespaced or structured commands such as:

```forester
\rel/in-host
\query/union
\transclude/title
```

Identifier segments usually contain letters, digits, and `-`. The lexer also
permits certain one-character special names after a backslash, which is why
forms like `\ ` or `\#` are valid identifiers in the concrete syntax.

## 3. Grouping with `{}`, `[]`, and `()`

Forester has three grouping forms:

- braces: `{ ... }`
- squares: `[ ... ]`
- parens: `( ... )`

All three can appear directly in text:

```forester
\p{You can write [links](target) and also nested {groups}.}
```

In practice:

- braces are the most common argument form
- square brackets are often used by command-specific syntax
- parentheses appear frequently in inline link-like notations

The parser treats these as generic grouped syntax unless a command gives them a
special meaning.

## 4. Top-level structure

A Forester file is a sequence of top-level expressions. In practice, beginners
often think of these as:

- metadata declarations like `\title{...}` or `\author{...}`
- body commands like `\p{...}`
- imports like `\import{...}`
- subtree declarations

Example:

```forester
\import{base-macros}

\title{A note}
\author{alice}

\p{This is the body.}
\p{A file may contain many top-level forms.}
```

At the syntax level, `\title`, `\author`, `\date`, `\taxon`, `\p`, `\em`, and
many other familiar commands are all just identifiers followed by arguments.
The parser does not hard-code those names specially.

## 5. Common command pattern: identifier plus argument

Many ordinary forms have this shape:

```forester
\command{...}
```

Examples:

```forester
\title{Forester}
\author{jonmsterling}
\p{A paragraph}
\em{emphasis}
\strong{strong emphasis}
\transclude{007P}
```

Syntactically, all of these are parsed as:

- an identifier
- followed by a brace group

The parser leaves the interpretation of many of these names to later stages.

## 6. Imports and exports

`import` and `export` are built-in syntactic forms:

```forester
\import{base-macros}
\export{public-name}
```

At the syntax level, both take a text-only argument. That means the content
inside braces is parsed as text and whitespace, not as a full nested Forester
expression.

At the language level, they are about visibility:

- `\import{address}` brings the exported bindings of another tree into scope in
  the current file.
- `\export{name}` makes a binding available outside the current scope, most
  importantly outside a `\namespace{...}` block.

For beginners, the practical mental model is:

- use `\import{...}` to say "I want to use definitions from somewhere else"
- use `\export{...}` to say "this name should be visible from outside here"

Imports are file-level. They belong at the top level of a tree, not inside a
subtree.

### `\import`

This is the common case:

```forester
\import{base-macros}

\p{\important-macro{hello}}
```

Here `base-macros` names another tree or module-like unit whose exported
definitions are brought into scope for the current file.

### `\export`

`export` matters most when you combine it with namespaces:

```forester
\namespace\math{
  \def\plus[x][y]{\x + \y}
  \export{plus}
}
```

The intended meaning is that `plus` is one of the names that should be visible
outside the namespace, where it will typically be known as `\math/plus`.

Without export, you should think of a definition as remaining internal to the
current namespace or module-like scope.

This is valid:

```forester
\import{base-macros}
```

This is not the intended shape:

```forester
\import{\some-command}
```

That is not the intended form because `import` expects a plain textual address,
not a nested Forester expression.

## 7. Defining macros and functions

Forester supports definitions with `\def`, `\let`, and `\fun`.

### `\def`

Defines a named macro:

```forester
\def\hello{name}{Hello, \name!}
```

With multiple bindings:

```forester
\def\pair[x][y]{(\x, \y)}
```

### `\let`

Binds a name to a value:

```forester
\let\site-name{My Forest}
```

It can also take binders:

```forester
\let\link-to[id]{[\id](\id)}
```

### `\fun`

Creates an anonymous function:

```forester
\fun[x]{Hello, \x}
```

### Lazy binders

Binders are written in square brackets. A binder may begin with `~` to mark it
as lazy:

```forester
\def\my-fun[x][~y]{Hello, \x and \y{}!}
```

## 8. Namespaces and opening names

Forester has namespace syntax:

```forester
\namespace\math{
  \def\plus[x][y]{\x + \y}
  \export{plus}
}
```

You can also open a namespace:

```forester
\open\math
```

This is why hierarchical identifiers such as `\math/plus` matter: outside the
namespace, exported names are understood with the namespace prefix attached.

## 9. Stateful bindings: `\alloc`, `\scope`, `\put`, `\put?`, `\get`

These forms are part of Forester’s scoped state mechanism.

```forester
\alloc\math-wrapper

\scope{
  \put\math-wrapper{\fun[x]{\<mml:math>{\x}}}
  \get\math-wrapper
}
```

The syntactic forms are:

- `\alloc\name`
- `\scope{...}`
- `\put\name{...}`
- `\put?\name{...}`
- `\get\name`

`\put?` is the concrete syntax for the parser’s `DEFAULT` token.

## 10. Subtrees

Forester supports inline subtrees:

```forester
\subtree[00O4]{
  \title{Inline subtrees}
  \p{A subtree can contain more Forester forms.}
}
```

The label in square brackets is optional:

```forester
\subtree{
  \title{Anonymous subtree}
  \p{This subtree has no explicit address.}
}
```

The body of a subtree contains top-level-style head nodes again, not arbitrary
text.

## 11. Verbatim blocks

Forester has two verbatim syntaxes.

### `\startverb ... \stopverb`

```forester
\pre{\startverb
let x = 1
\stopverb}
```

### `\verb<herald>| ... <herald>`

```forester
\pre\verb<<<|
\def\hello{name}{Hello}
<<<
```

The delimiter after `\verb` is user-chosen. This is useful when the content
contains braces or other Forester syntax and you want it taken literally.

## 12. Math syntax

Forester has two built-in math forms:

- inline math: `#{ ... }`
- display math: `##{ ... }`

Examples:

```forester
\p{Inline math looks like #{\alpha + \beta}.}

##{\int_0^1 f(x)\,dx}
```

Inside math content, the parser still accepts textual content and commands.

## 13. XML literals

Forester supports XML-like identifiers and namespace declarations.

### Namespace declaration

```forester
\xmlns:html{http://www.w3.org/1999/xhtml}
```

### XML element identifier

```forester
\<html:mark>{highlighted}
\<mml:math>[display]{block}{...}
```

The general idea is:

- `\<name>` or `\<prefix:name>` creates an XML element identifier
- square-bracket groups can be used for XML-style attributes
- brace groups provide the attribute values and children

The parser handles the lexical syntax of XML names directly.

## 14. Objects, patches, and calls

Forester includes object-like syntax.

### Objects

```forester
\object[self]{
  [method1]{some code}
  [method2]{\self#method1}
}
```

### Patches

```forester
\patch{\my-object}[self][super]{
  [method1]{
    \self/super#method1
    more code
  }
}
```

The second binder in `\patch` is optional.

### Calls

```forester
\call{\some-expression}{method-name}
```

The second argument is text-only.

## 15. Datalog syntax

Forester includes a datalog sublanguage inside `\datalog{...}`.

Example rule:

```forester
\datalog{
  \rel/in-host ?X -: {\rel/is-node ?X}
}
```

Example query:

```forester
\datalog{
  ?X -:
    {\rel/has-author ?X @{jonmsterling}}
    {\rel/is-reference ?X}
}
```

Important datalog syntax:

- variables begin with `?`, for example `?X`
- `-:` is the turnstile
- `'{...}` embeds literal content
- `@{...}` embeds a URI-like constant
- premises are wrapped in braces
- `#` separates positive and negative premises in a query

## 16. Comments

A `%` starts a comment:

```forester
\title{Example}
% this is a comment
\p{Visible text}
```

Comments run to the end of the line. In the lexer they are skipped, so they do
not normally appear as syntax tree nodes in this parser.

## 17. A larger example

```forester
\import{base-macros}

\title{Example note}
\author{alice}

\def\hello[name]{Hello, \name!}

\p{\hello{world}}

\subtree[EX01]{
  \title{Nested section}
  \p{This is inside a subtree.}
}

\xmlns:html{http://www.w3.org/1999/xhtml}
\<html:mark>{highlighted}
```

This single file demonstrates:

- a top-level import
- ordinary metadata commands
- a macro definition
- nested command application
- a subtree
- XML namespace and literal syntax

## 18. Practical reading rule

When reading Forester syntax, the most reliable mental model is:

1. Read `\name` as an identifier or built-in keyword.
2. Look at the next groups: `{}`, `[]`, `()`.
3. Decide whether the command is one of the built-in syntactic forms such as
   `\def`, `\let`, `\fun`, `\subtree`, `\datalog`, `\object`, or `\patch`.
4. Otherwise, treat it as a general command applied to grouped arguments.

If you want the exact formal grammar, see
[syntax-bnf.md](/home/brian/projects/tree-sitter-forester/docs/syntax-bnf.md).

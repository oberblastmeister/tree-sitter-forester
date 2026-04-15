# Forester Syntax Specification

This document gives a concrete syntax specification for Forester in a BNF-like
notation. It is based on the parser and lexer in:

- `spec/Grammar.mly`
- `spec/Lexer.mll`

This is a syntax specification, not a semantic one. It describes what source
forms the parser accepts.

## Conventions

- Terminals are written in double quotes, like `"{"`.
- Lexical token names are written in angle brackets, like `<TEXT>`.
- `*` means zero or more repetitions.
- `+` means one or more repetitions.
- `?` means optional.
- Parentheses group productions.

Some productions below are "BNF-like" rather than strict classical BNF because
that is a clearer way to present the lexer-driven structure.

## 1. Lexical structure

### 1.1 Character classes

```bnf
<digit>              ::= "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
<alpha>              ::= "a" | ... | "z" | "A" | ... | "Z"
<wschar>             ::= " " | "\t"
<newline>            ::= "\n" | "\r" | "\r\n"
```

### 1.2 Identifier fragments

```bnf
<simple-name-char>   ::= <alpha> | <digit> | "-"
<simple-name>        ::= <simple-name-char>*

<special-name>       ::= "\" | "," | "\"" | "`" | "_" | ";" | "#"
                       | "{" | "}" | "[" | "]" | " " | "|"

<xml-base-ident>     ::= <alpha> (<alpha> | <digit> | "-" | "_")*
<xml-qname>          ::= <xml-base-ident>
                       | <xml-base-ident> ":" <xml-base-ident>
```

### 1.3 Text and whitespace

```bnf
<TEXT>               ::= one or more characters other than:
                         " ", "%", "#", "\", "{", "}", "[", "]", "(", ")",
                         "\r", "\n"

<WHITESPACE>         ::= (<wschar>+ | <newline>)+
```

### 1.4 Comments

```bnf
<comment>            ::= "%" <not-newline>* (<newline> <wschar>*)?
```

Comments are skipped by the lexer.

### 1.5 Primitive tokens

```bnf
"#{"                 ::= inline math opener
"##{"                ::= display math opener
"-:"                 ::= datalog entailment token
"'"                  ::= tick token
"@"                  ::= at-sign token
"#"                  ::= hash token
"{"                  ::= left brace
"}"                  ::= right brace
"["                  ::= left square bracket
"]"                  ::= right square bracket
"("                  ::= left parenthesis
")"                  ::= right parenthesis
```

### 1.6 Variables and hash identifiers

```bnf
<DX_VAR>             ::= "?" <simple-name>
<HASH_IDENT>         ::= "#" <simple-name>
```

In practice these are used as datalog variables and hash-prefixed identifiers.

## 2. Command lexing

When the lexer sees a backslash in normal mode, it switches to command lexing.

### 2.1 Command keywords

```bnf
"\import"            ::= IMPORT
"\export"            ::= EXPORT
"\def"               ::= DEF
"\namespace"         ::= NAMESPACE
"\let"               ::= LET
"\fun"               ::= FUN
"\open"              ::= OPEN
"\object"            ::= OBJECT
"\patch"             ::= PATCH
"\call"              ::= CALL
"\subtree"           ::= SUBTREE
"\scope"             ::= SCOPE
"\put"               ::= PUT
"\put?"              ::= DEFAULT
"\get"               ::= GET
"\alloc"             ::= ALLOC
"\datalog"           ::= DATALOG
```

### 2.2 XML command tokens

```bnf
<XML_ELT_IDENT>      ::= "\<" <xml-qname> ">"
<DECL_XMLNS>         ::= "\xmlns:" <xml-base-ident>
```

### 2.3 General identifiers

```bnf
<ident-atom>         ::= <simple-name> | <special-name>
<IDENT_TOKEN>        ::= <ident-atom>
```

Examples:

```text
\title
\transclude
\rel/in-host
\self/super
```

## 3. Verbatim forms

The lexer recognizes two verbatim syntaxes:

```bnf
<VERBATIM>           ::= "\startverb" <verbatim-body> "\stopverb"
                       | "\verb" <verbatim-herald> "|" <verbatim-body> <verbatim-herald>

<verbatim-herald>    ::= one or more characters other than:
                         " ", "\t", "\r", "\n", "|"
```

The body is taken literally until the matching terminator is encountered.

## 4. Top-level grammar

```bnf
<main>               ::= <ws-list-head-node-or-import> EOF

<ws-list-head-node-or-import>
                      ::= (<WHITESPACE> | <head-node-or-import>)*

<head-node-or-import>
                      ::= <head-node>
                       | "\import" <txt-arg>
```

## 5. Expressions and grouped forms

```bnf
<textual-node>       ::= <TEXT>
                       | <WHITESPACE>
                       | <head-node1>

<textual-expr>       ::= <textual-node>*

<code-expr>          ::= (<WHITESPACE> | <head-node1>)*

<brace-textual>      ::= "{" <textual-expr> "}"
<square-textual>     ::= "[" <textual-expr> "]"
<paren-textual>      ::= "(" <textual-expr> ")"
```

These generic grouped forms are also valid head nodes in their own right.

## 6. Head nodes

```bnf
<head-node>          ::= <definition>
                       | <alloc>
                       | <export>
                       | <namespace>
                       | <subtree>
                       | <function>
                       | <let-binding>
                       | <identifier-node>
                       | <hash-identifier-node>
                       | <scope>
                       | <put>
                       | <default-put>
                       | <get>
                       | <open>
                       | <xml-identifier-node>
                       | <xmlns-declaration>
                       | <object>
                       | <patch>
                       | <call>
                       | <datalog>
                       | <verbatim-node>
                       | <inline-math>
                       | <display-math>
                       | <brace-textual>
                       | <square-textual>
                       | <paren-textual>
```

### 6.1 Head node extensions inside text

```bnf
<head-node1>         ::= <head-node>
                       | "-:"
                       | <DX_VAR>
                       | "'"
                       | "@"
                       | "#"
```

This is why `-:`, `?X`, `'`, `@`, and `#` can appear as literal textual items
inside grouped textual content.

## 7. Built-in syntactic forms

### 7.1 Definitions and bindings

```bnf
<definition>         ::= "\def" <fun-spec>
<let-binding>        ::= "\let" <fun-spec>
<function>           ::= "\fun" <binder> <arg>

<fun-spec>           ::= <ident> <binder> <arg>

<binder>             ::= <binding>*
<binding>            ::= "[" <bvar-with-strictness> "]"

<bvar-with-strictness>
                      ::= <TEXT>
```

Syntactically, a binder is just a square-bracketed text token. Semantically, a
leading `~` marks lazy binding.

### 7.2 Imports, exports, and names

```bnf
<export>             ::= "\export" <txt-arg>
<alloc>              ::= "\alloc" <ident>
<open>               ::= "\open" <ident>
<identifier-node>    ::= <ident>
<hash-identifier-node>
                      ::= <HASH_IDENT>
```

### 7.3 Namespace

```bnf
<namespace>          ::= "\namespace" <ident> "{" <code-expr> "}"
```

### 7.4 Subtree

```bnf
<subtree>            ::= "\subtree" <subtree-label>? "{"
                         <ws-list-head-node>
                         "}"

<subtree-label>      ::= "[" <wstext> "]"
<ws-list-head-node>  ::= (<WHITESPACE> | <head-node>)*
```

### 7.5 Scope and fluid bindings

```bnf
<scope>              ::= "\scope" <arg>
<put>                ::= "\put" <ident> <arg>
<default-put>        ::= "\put?" <ident> <arg>
<get>                ::= "\get" <ident>
```

### 7.6 XML forms

```bnf
<xml-identifier-node>
                      ::= <XML_ELT_IDENT>

<xmlns-declaration>  ::= <DECL_XMLNS> <txt-arg>
```

### 7.7 Objects and patches

```bnf
<object>             ::= "\object" <bare-binding>? "{"
                         <ws-list-method-decl>
                         "}"

<patch>              ::= "\patch" "{"
                         <code-expr>
                         "}"
                         <patch-bindings>
                         "{"
                         <ws-list-method-decl>
                         "}"

<patch-bindings>     ::= <bare-binding> <bare-binding>
                       | <bare-binding>
                       | ε

<bare-binding>       ::= "[" <TEXT> "]"

<method-decl>        ::= "[" <TEXT> "]" <WHITESPACE>* <arg>
<ws-list-method-decl>
                      ::= (<WHITESPACE> | <method-decl>)*
```

### 7.8 Call

```bnf
<call>               ::= "\call" "{" <code-expr> "}" <txt-arg>
```

### 7.9 Verbatim and grouped nodes

```bnf
<verbatim-node>      ::= <VERBATIM>

<inline-math>        ::= "#{" <textual-expr> "}"
<display-math>       ::= "##{" <textual-expr> "}"
```

## 8. Arguments

```bnf
<arg>                ::= <brace-textual>
                       | <VERBATIM>

<txt-arg>            ::= "{" <wstext> "}"

<wstext>             ::= (<TEXT> | <WHITESPACE>)*
```

`<arg>` accepts nested Forester syntax via `<textual-expr>`.

`<txt-arg>` is text-only and does not parse nested commands.

## 9. Identifiers

```bnf
<ident>              ::= <IDENT_TOKEN> ( "/" <IDENT_TOKEN> )*
```

Operationally, this is produced by the lexer as a nonempty slash-separated list
of identifier segments.

## 10. Datalog sublanguage

```bnf
<datalog>            ::= "\datalog" "{"
                         <WHITESPACE>*
                         <dx-sequent-node>
                         "}"

<dx-sequent-node>    ::= <dx-prop> "-:" <ws-list-dx-prop-braces>
                       | <DX_VAR> <WHITESPACE>* "-:" <ws-list-dx-prop-braces>
                       | <DX_VAR> <WHITESPACE>* "-:"
                         <ws-list-dx-prop-braces>
                         "#"
                         <ws-list-dx-prop-braces>

<ws-list-dx-prop-braces>
                      ::= (<WHITESPACE> | "{" <dx-prop> "}")*

<dx-prop>            ::= <dx-rel> <ws-list-dx-term>
<ws-list-dx-term>    ::= (<WHITESPACE> | <dx-term>)*

<dx-rel>             ::= <ident>
                       | "'" <arg>

<dx-term>            ::= <dx-term-node>

<dx-term-node>       ::= <DX_VAR>
                       | "'" <arg>
                       | "@" <arg>
```

Interpretation:

- `?X` is a datalog variable
- `'{...}` is a content constant
- `@{...}` is a URI constant
- `#` separates positive and negative premises in query form

## 11. Summary grammar

For quick reference, the essential structural grammar is:

```bnf
<main>               ::= (<WHITESPACE> | <head-node-or-import>)*

<head-node-or-import>
                      ::= <head-node>
                       | "\import" <txt-arg>

<head-node>          ::= "\def" <fun-spec>
                       | "\alloc" <ident>
                       | "\export" <txt-arg>
                       | "\namespace" <ident> "{" <code-expr> "}"
                       | "\subtree" ("[" <wstext> "]")? "{"
                         (<WHITESPACE> | <head-node>)*
                         "}"
                       | "\fun" <binder> <arg>
                       | "\let" <fun-spec>
                       | <ident>
                       | <HASH_IDENT>
                       | "\scope" <arg>
                       | "\put" <ident> <arg>
                       | "\put?" <ident> <arg>
                       | "\get" <ident>
                       | "\open" <ident>
                       | <XML_ELT_IDENT>
                       | <DECL_XMLNS> <txt-arg>
                       | "\object" <bare-binding>? "{"
                         (<WHITESPACE> | <method-decl>)*
                         "}"
                       | "\patch" "{" <code-expr> "}" <patch-bindings> "{"
                         (<WHITESPACE> | <method-decl>)*
                         "}"
                       | "\call" "{" <code-expr> "}" <txt-arg>
                       | "\datalog" "{"
                         <WHITESPACE>* <dx-sequent-node> "}"
                       | <VERBATIM>
                       | "#{" <textual-expr> "}"
                       | "##{" <textual-expr> "}"
                       | "{" <textual-expr> "}"
                       | "[" <textual-expr> "]"
                       | "(" <textual-expr> ")"
```

## 12. Notes on exactness

Two details are worth keeping in mind:

- The real lexer is mode-based, so command lexing starts only after `\`.
- The exact tokenization of identifiers and verbatim blocks is determined by
  `Lexer.mll`, not only by the high-level grammar productions above.

For implementation-level truth, `spec/Grammar.mly` and `spec/Lexer.mll` remain
authoritative.

const SIMPLE_NAME = /[A-Za-z0-9-]+/;
const XML_BASE_IDENT = /[A-Za-z][A-Za-z0-9_-]*/;

function keyword(name) {
  return token(prec(1, `\\${name}`));
}

function pathStart() {
  return token(
    prec(
      1,
      choice(
        seq("\\", SIMPLE_NAME),
        seq("\\", /[\\,"`_;#{}\[\] |]/),
      ),
    ),
  );
}

function pathSegment() {
  return token(choice(SIMPLE_NAME, /[\\,"`_;#{}\[\] |]/));
}

module.exports = grammar({
  name: "forester",

  extras: ($) => [$.comment],

  externals: ($) => [$.verbatim],

  supertypes: ($) => [$.head_node, $.head_node1, $.textual_node],

  conflicts: ($) => [[$.patch]],

  rules: {
    source_file: ($) =>
      repeat(choice($.whitespace, $.head_node_or_import)),

    comment: () =>
      token(seq("%", repeat(/[^\r\n]/), optional(seq(/\r?\n/, /[ \t]*/)))),

    whitespace: () => token(choice(/[ \t]+/, /\r?\n/)),

    text: () => token(/[^\s%#\\{}\[\]()\r\n]+/),

    dx_entailed: () => token("-:"),
    dx_variable: () => token(seq("?", /[A-Za-z0-9-]+/)),
    tick: () => token("'"),
    at_sign: () => token("@"),
    hash: () => token("#"),
    hash_identifier: () => token(seq("#", /[A-Za-z0-9-]+/)),

    import_keyword: () => keyword("import"),
    export_keyword: () => keyword("export"),
    def_keyword: () => keyword("def"),
    namespace_keyword: () => keyword("namespace"),
    let_keyword: () => keyword("let"),
    fun_keyword: () => keyword("fun"),
    open_keyword: () => keyword("open"),
    object_keyword: () => keyword("object"),
    patch_keyword: () => keyword("patch"),
    call_keyword: () => keyword("call"),
    subtree_keyword: () => keyword("subtree"),
    scope_keyword: () => keyword("scope"),
    put_keyword: () => keyword("put"),
    default_keyword: () => keyword("put?"),
    get_keyword: () => keyword("get"),
    alloc_keyword: () => keyword("alloc"),
    datalog_keyword: () => keyword("datalog"),

    xml_identifier: () =>
      token(
        prec(
          2,
          seq(
            "\\<",
            XML_BASE_IDENT,
            optional(seq(":", XML_BASE_IDENT)),
            ">",
          ),
        ),
      ),

    xmlns_name: () =>
      token(prec(2, seq("\\xmlns:", XML_BASE_IDENT))),

    command_path: ($) =>
      seq(
        field("head", $.path_head),
        repeat(seq("/", field("segment", $.path_segment))),
      ),

    path_head: () => pathStart(),
    path_segment: () => pathSegment(),

    head_node_or_import: ($) => choice($.import_statement, $.head_node),

    head_node: ($) =>
      choice(
        $.definition,
        $.alloc,
        $.export_statement,
        $.namespace,
        $.subtree,
        $.function,
        $.let_binding,
        $.identifier,
        $.hash_identifier,
        $.scope,
        $.put,
        $.default_put,
        $.get,
        $.open,
        $.xml_identifier,
        $.xmlns_declaration,
        $.object,
        $.patch,
        $.call,
        $.datalog,
        $.verbatim,
        $.inline_math,
        $.display_math,
        $.brace_group,
        $.square_group,
        $.paren_group,
      ),

    head_node1: ($) =>
      choice(
        $.head_node,
        $.dx_entailed,
        $.dx_variable,
        $.tick,
        $.at_sign,
        $.hash,
      ),

    textual_node: ($) => choice($.text, $.whitespace, $.head_node1),

    identifier: ($) => $.command_path,

    import_statement: ($) =>
      seq($.import_keyword, field("argument", $.text_argument)),

    export_statement: ($) =>
      seq($.export_keyword, field("argument", $.text_argument)),

    alloc: ($) =>
      seq($.alloc_keyword, field("name", $.command_path)),

    namespace: ($) =>
      seq(
        $.namespace_keyword,
        field("name", $.command_path),
        "{",
        field("body", repeat(choice($.whitespace, $.head_node1))),
        "}",
      ),

    subtree: ($) =>
      seq(
        $.subtree_keyword,
        optional(field("label", $.subtree_label)),
        "{",
        field("body", repeat(choice($.whitespace, $.head_node))),
        "}",
      ),

    subtree_label: ($) => seq("[", repeat(choice($.text, $.whitespace)), "]"),

    function: ($) =>
      seq(
        $.fun_keyword,
        field("bindings", repeat($.binding)),
        field("argument", $.argument),
      ),

    let_binding: ($) =>
      seq(
        $.let_keyword,
        field("name", $.command_path),
        field("bindings", repeat($.binding)),
        field("argument", $.argument),
      ),

    definition: ($) =>
      seq(
        $.def_keyword,
        field("name", $.command_path),
        field("bindings", repeat($.binding)),
        field("argument", $.argument),
      ),

    scope: ($) =>
      seq($.scope_keyword, field("argument", $.argument)),

    put: ($) =>
      seq(
        $.put_keyword,
        field("name", $.command_path),
        field("argument", $.argument),
      ),

    default_put: ($) =>
      seq(
        $.default_keyword,
        field("name", $.command_path),
        field("argument", $.argument),
      ),

    get: ($) =>
      seq($.get_keyword, field("name", $.command_path)),

    open: ($) =>
      seq($.open_keyword, field("name", $.command_path)),

    xmlns_declaration: ($) =>
      seq($.xmlns_name, field("argument", $.text_argument)),

    object: ($) =>
      seq(
        $.object_keyword,
        optional(field("self", $.bare_binding)),
        "{",
        field("methods", repeat(choice($.whitespace, $.method_decl))),
        "}",
      ),

    patch: ($) =>
      seq(
        $.patch_keyword,
        "{",
        field("object", repeat(choice($.whitespace, $.head_node1))),
        "}",
        optional(field("self", $.bare_binding)),
        optional(field("super", $.bare_binding)),
        "{",
        field("methods", repeat(choice($.whitespace, $.method_decl))),
        "}",
      ),

    call: ($) =>
      seq(
        $.call_keyword,
        "{",
        field("callee", repeat(choice($.whitespace, $.head_node1))),
        "}",
        field("argument", $.text_argument),
      ),

    datalog: ($) =>
      seq(
        $.datalog_keyword,
        "{",
        repeat($.whitespace),
        field("body", $.dx_sequent_node),
        "}",
      ),

    inline_math: ($) =>
      seq("#{", field("body", repeat($.textual_node)), "}"),

    display_math: ($) =>
      seq("##{", field("body", repeat($.textual_node)), "}"),

    brace_group: ($) =>
      seq("{", field("body", repeat($.textual_node)), "}"),

    square_group: ($) =>
      seq("[", field("body", repeat($.textual_node)), "]"),

    paren_group: ($) =>
      seq("(", field("body", repeat($.textual_node)), ")"),

    argument: ($) => choice($.brace_group, $.verbatim),

    text_argument: ($) => seq("{", field("body", repeat(choice($.text, $.whitespace))), "}"),

    binding: ($) => $.bare_binding,
    bare_binding: ($) => seq("[", field("name", $.text), "]"),

    method_decl: ($) =>
      seq(
        "[",
        field("name", $.text),
        "]",
        repeat($.whitespace),
        field("value", $.argument),
      ),

    dx_rel: ($) =>
      choice($.command_path, seq($.tick, field("argument", $.argument))),

    dx_term_node: ($) =>
      choice(
        $.dx_variable,
        seq($.tick, field("argument", $.argument)),
        seq($.at_sign, field("argument", $.argument)),
      ),

    dx_term: ($) => $.dx_term_node,

    dx_prop: ($) =>
      seq(field("relation", $.dx_rel), repeat(choice($.whitespace, $.dx_term))),

    datalog_premise: ($) => seq("{", field("body", $.dx_prop), "}"),

    dx_sequent_node: ($) =>
      choice(
        seq(
          field("goal", $.dx_prop),
          $.dx_entailed,
          field("positive", repeat(choice($.whitespace, $.datalog_premise))),
        ),
        seq(
          field("query", $.dx_variable),
          repeat($.whitespace),
          $.dx_entailed,
          field("positive", repeat(choice($.whitespace, $.datalog_premise))),
        ),
        seq(
          field("query", $.dx_variable),
          repeat($.whitespace),
          $.dx_entailed,
          field("positive", repeat(choice($.whitespace, $.datalog_premise))),
          $.hash,
          field("negative", repeat(choice($.whitespace, $.datalog_premise))),
        ),
      ),
  },
});

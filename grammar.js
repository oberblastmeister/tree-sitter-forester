module.exports = grammar({
  name: "forester",

  extras: () => [],

  rules: {
    source_file: ($) => repeat(choice($.line, $.newline)),
    line: () => /[^\n]+/,
    newline: () => "\n",
  },
});

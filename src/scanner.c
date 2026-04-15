#include "tree_sitter/parser.h"

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

enum TokenType {
  VERBATIM,
};

static void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static bool advance_if(TSLexer *lexer, int32_t expected) {
  if (lexer->lookahead != expected) {
    return false;
  }
  advance(lexer);
  return true;
}

static bool advance_string(TSLexer *lexer, const char *text) {
  for (size_t i = 0; text[i] != '\0'; i++) {
    if (lexer->lookahead != text[i]) {
      return false;
    }
    advance(lexer);
  }
  return true;
}

static bool is_verbatim_herald_char(int32_t c) {
  return c != 0 && c != ' ' && c != '\t' && c != '\r' && c != '\n' && c != '|';
}

static bool scan_until_string(TSLexer *lexer, const char *terminator, size_t length) {
  size_t matched = 0;

  while (lexer->lookahead != 0) {
    if (lexer->lookahead == terminator[matched]) {
      advance(lexer);
      matched++;
      if (matched == length) {
        lexer->mark_end(lexer);
        lexer->result_symbol = VERBATIM;
        return true;
      }
      continue;
    }

    bool restart = lexer->lookahead == terminator[0];
    advance(lexer);
    matched = restart ? 1 : 0;
  }

  return false;
}

void *tree_sitter_forester_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_forester_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned tree_sitter_forester_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_forester_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_forester_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  (void)payload;

  if (!valid_symbols[VERBATIM] || lexer->lookahead != '\\') {
    return false;
  }

  advance(lexer);

  if (advance_string(lexer, "startverb")) {
    return scan_until_string(lexer, "\\stopverb", strlen("\\stopverb"));
  }

  if (!advance_string(lexer, "verb")) {
    return false;
  }

  char herald[64];
  size_t herald_length = 0;
  while (is_verbatim_herald_char(lexer->lookahead)) {
    if (herald_length + 1 >= sizeof(herald)) {
      return false;
    }
    herald[herald_length++] = (char)lexer->lookahead;
    advance(lexer);
  }

  if (herald_length == 0 || !advance_if(lexer, '|')) {
    return false;
  }

  herald[herald_length] = '\0';
  return scan_until_string(lexer, herald, herald_length);
}

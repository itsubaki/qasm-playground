# OpenQASM lexer

[qasm3Lexer.g4](https://github.com/openqasm/openqasm/blob/7e6a33c8e95a0f65137e2568e20c02bf7a9bc2a4/source/grammar/qasm3Lexer.g4)
is copied unchanged from OpenQASM under the [Apache 2.0 license](LICENSE).

The editor uses the checked-in TypeScript lexer. Run `make antlr` from the
repository root to download the pinned grammar and regenerate the lexer.
This requires Java 11 or later, curl and shasum. The target verifies the
ANTLR jar before running it. Keep its version in sync with the antlr4 runtime
in package.json.

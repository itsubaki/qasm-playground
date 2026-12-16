# OpenQASM lexer

[qasm3Lexer.g4](https://github.com/openqasm/openqasm/blob/7e6a33c8e95a0f65137e2568e20c02bf7a9bc2a4/source/grammar/qasm3Lexer.g4)
is copied unchanged from OpenQASM under the [Apache 2.0 license](LICENSE).

The editor uses the checked-in TypeScript lexer. To regenerate it from this
directory, use ANTLR 4.13.2 (matching the antlr4 runtime in package.json).

```sh
out=$(mktemp -d)
antlr4 -Dlanguage=TypeScript -o "$out" qasm3Lexer.g4
sed 's/[[:blank:]]*$//' "$out/qasm3Lexer.ts" > ../lib/generated/qasm3Lexer.ts
```

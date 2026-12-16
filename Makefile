SHELL := /bin/bash

run:
	pnpm run dev

install:
	npm install -g pnpm
	pnpm install

update:
	pnpm update --latest '!eslint' '!typescript'
	pnpm update eslint typescript
	pnpm peers check
	pnpm audit

build:
	pnpm run build

test:
	pnpm run test:coverage

lint:
	pnpm exec eslint .

OPENQASM_REV := 7e6a33c8e95a0f65137e2568e20c02bf7a9bc2a4
ANTLR_VERSION := 4.13.2
ANTLR_SHA256 := eae2dfa119a64327444672aff63e9ec35a20180dc5b8090b7a6ab85125df4d76

.PHONY: antlr
antlr:
	@set -eu; \
	tmp=$$(mktemp -d); \
	trap 'rm -rf "$$tmp"' EXIT; \
	curl -fsSL https://raw.githubusercontent.com/openqasm/openqasm/$(OPENQASM_REV)/source/grammar/qasm3Lexer.g4 -o "$$tmp/qasm3Lexer.g4"; \
	curl -fsSL https://www.antlr.org/download/antlr-$(ANTLR_VERSION)-complete.jar -o "$$tmp/antlr.jar"; \
	(cd "$$tmp" && echo "$(ANTLR_SHA256)  antlr.jar" | shasum -a 256 -c - && java -jar antlr.jar -Dlanguage=TypeScript qasm3Lexer.g4); \
	sed 's/[[:blank:]]*$$//' "$$tmp/qasm3Lexer.ts" > lib/generated/qasm3Lexer.ts; \
	cp "$$tmp/qasm3Lexer.g4" grammar/qasm3Lexer.g4

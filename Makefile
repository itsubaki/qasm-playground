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

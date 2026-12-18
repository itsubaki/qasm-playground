import { describe, expect, it } from "vitest"
import { examples } from "./examples"
import { highlight } from "./highlight"

describe("highlight", () => {
    it("colors OpenQASM tokens, including hidden comments", () => {
        const code = 'OPENQASM 3.0;\ninclude "stdgates.inc";\nqubit q; h q; // 🙂\n/* cx */ measure q;'
        expect(highlight(code).filter(segment => segment.kind)).toEqual([
            { text: "OPENQASM", kind: "keyword" },
            { text: "3.0", kind: "literal" },
            { text: "include", kind: "keyword" },
            { text: '"stdgates.inc"', kind: "string" },
            { text: "qubit", kind: "type" },
            { text: "h", kind: "gate" },
            { text: "// 🙂", kind: "comment" },
            { text: "/* cx */", kind: "comment" },
            { text: "measure", kind: "keyword" },
        ])
    })

    it("resolves declarations and modified calls across comments and gate bodies", () => {
        const code = `
            gate /* 🙂 */ turn(theta) x { rx(theta) x; }
            gate pair a, b { ctrl @ turn(pi / 2) a, b; }
            pair q[0], q[1];
            if (flag) inv @ turn /* angle */ (pi) $0;
        `
        expect(highlight(code).filter(s => s.kind === "gate").map(s => s.text))
            .toEqual(["turn", "rx", "pair", "turn", "pair", "turn"])
    })

    it("keeps gate names local to the current source and ignores non-gate uses", () => {
        const code = "gate flip q { x q; } flip q;"
        expect(highlight(code).filter(s => s.kind === "gate").map(s => s.text))
            .toEqual(["flip", "x", "flip"])
        expect(highlight("// gate flip q {}\nflip q; qubit x; h x; bit[2] y; y[0] = measure x;")
            .filter(s => s.kind === "gate").map(s => s.text)).toEqual(["h"])
    })

    it("distinguishes nested parameters and durations from ordinary function calls", () => {
        const code = "gate turn(a) q {} turn(f(pi))[10ns] q; turn(pi); turn("
        expect(highlight(code).filter(s => s.kind === "gate").map(s => s.text))
            .toEqual(["turn", "turn", "turn"])
    })

    it("highlights subroutine declarations, standalone calls and nested expressions", () => {
        const code = `
            def /* comment */ twice(int n) -> int { return n + n; }
            def prepare(qubit q) { h q; }
            prepare /* comment */ (q);
            int result = twice(twice(2));
        `
        expect(highlight(code).filter(s => s.kind === "subroutine").map(s => s.text))
            .toEqual(["twice", "prepare", "prepare", "twice", "twice"])
    })

    it("only resolves calls to subroutines declared in the current source", () => {
        const code = "def foo(qubit q) {} foo q; int foo; foo("
        expect(highlight(code).filter(s => s.kind === "subroutine").map(s => s.text))
            .toEqual(["foo", "foo"])
        expect(highlight("/* def foo() {} */ foo();").some(s => s.kind === "subroutine")).toBe(false)
    })

    it("preserves examples, whitespace and incomplete input verbatim", () => {
        for (const code of ["", "  \t\n", 'include "std', "θ = ?\n\t/*", ...examples.map(e => e.code)]) {
            expect(highlight(code).map(segment => segment.text).join("")).toBe(code)
        }
    })
})

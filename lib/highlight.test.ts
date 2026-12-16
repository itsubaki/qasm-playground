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

    it("preserves examples, whitespace and incomplete input verbatim", () => {
        for (const code of ["", "  \t\n", 'include "std', "θ = ?\n\t/*", ...examples.map(e => e.code)]) {
            expect(highlight(code).map(segment => segment.text).join("")).toBe(code)
        }
    })
})

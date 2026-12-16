import { CharStream } from "antlr4"
import Lexer from "./generated/qasm3Lexer"

const gates = new Set("U p x y z h s sdg t tdg sx rx ry rz cx cy cz cp crx cry crz ch swap ccx cswap cu CX phase cphase id u1 u2 u3".split(" "))

function tokenKind(type: number, text: string) {
    if (type === Lexer.Identifier) return gates.has(text) ? "gate" : undefined
    if (type >= Lexer.QREG && type <= Lexer.STRETCH) return "type"
    if (type >= Lexer.OPENQASM && type <= Lexer.BARRIER) return "keyword"
    switch (type) {
        case Lexer.LineComment:
        case Lexer.BlockComment:
        case Lexer.CAL_PRELUDE_COMMENT:
        case Lexer.DEFCAL_PRELUDE_COMMENT:
            return "comment"
        case Lexer.BitstringLiteral:
        case Lexer.StringLiteral:
            return "string"
        case Lexer.BooleanLiteral:
        case Lexer.VersionSpecifier:
        case Lexer.BinaryIntegerLiteral:
        case Lexer.OctalIntegerLiteral:
        case Lexer.DecimalIntegerLiteral:
        case Lexer.HexIntegerLiteral:
        case Lexer.FloatLiteral:
        case Lexer.ImaginaryLiteral:
        case Lexer.TimingLiteral:
            return "literal"
    }
}

type Segment = { text: string, kind?: ReturnType<typeof tokenKind> }

export function highlight(code: string) {
    // Keep token offsets in UTF-16 units for String.slice, including after emoji.
    const lexer = new Lexer(new CharStream(code, false))
    lexer.removeErrorListeners()
    const segments: Segment[] = []
    let offset = 0
    for (const token of lexer.getAllTokens()) {
        const text = code.slice(token.start, token.stop + 1)
        const kind = tokenKind(token.type, text)
        if (!kind) continue

        // Preserve skipped whitespace and incomplete input between colored tokens.
        if (offset < token.start) segments.push({ text: code.slice(offset, token.start) })
        segments.push({ text, kind })
        offset = token.stop + 1
    }
    if (offset < code.length) segments.push({ text: code.slice(offset) })
    return segments
}

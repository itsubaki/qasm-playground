import { CharStream, Token } from "antlr4"
import Lexer from "./generated/qasm3Lexer"

const standardGates = new Set("U p x y z h s sdg t tdg sx rx ry rz cx cy cz cp crx cry crz ch swap ccx cswap cu CX phase cphase id u1 u2 u3".split(" "))

// A call can follow a block, a control condition, or a modifier such as ctrl @.
const callPrefixes = new Set([
    Lexer.SEMICOLON, Lexer.LBRACE, Lexer.RBRACE, Lexer.RPAREN, Lexer.ELSE,
    Lexer.AT, Lexer.AnnotationKeyword, Lexer.PRAGMA, Lexer.RemainingLineContent,
])

// Skip optional parameters and duration to distinguish calls from x[i] = ... or f(...).
function hasGateOperand(tokens: Token[], index: number) {
    for (const [open, close] of [[Lexer.LPAREN, Lexer.RPAREN], [Lexer.LBRACKET, Lexer.RBRACKET]]) {
        if (tokens[index]?.type !== open) continue
        let depth = 1
        index++
        while (depth && index < tokens.length) {
            const type = tokens[index++].type
            if (type === Lexer.SEMICOLON) return false
            if (type === open) depth++
            if (type === close) depth--
        }
    }
    const operand = tokens[index]?.type
    // Keep the color while typing an unfinished call.
    return operand === undefined || operand === Lexer.Identifier || operand === Lexer.HardwareQubit
}

type CallableKind = "gate" | "subroutine"

function callableTokens(tokens: Token[]) {
    const source = tokens.filter(token => token.channel === Token.DEFAULT_CHANNEL)
    const declared = new Map<string, CallableKind>()
    const kinds = new Map<Token, CallableKind>()
    for (const [i, token] of source.entries()) {
        if (token.type !== Lexer.Identifier) continue
        const previous = source[i - 1]?.type
        if (previous !== Lexer.GATE && previous !== Lexer.DEF) continue
        const kind = previous === Lexer.GATE ? "gate" : "subroutine"
        declared.set(token.text, kind)
        kinds.set(token, kind)
    }

    for (const [i, token] of source.entries()) {
        if (token.type !== Lexer.Identifier || kinds.has(token)) continue
        const kind = declared.get(token.text)
        // Subroutine calls can also appear inside expressions.
        if (kind === "subroutine") {
            if (source[i + 1]?.type === Lexer.LPAREN) kinds.set(token, kind)
            continue
        }
        if (i > 0 && !callPrefixes.has(source[i - 1].type)) continue
        if (kind !== "gate" && !standardGates.has(token.text)) continue
        if (hasGateOperand(source, i + 1)) kinds.set(token, "gate")
    }
    return kinds
}

function tokenKind(type: number, callable?: CallableKind) {
    if (callable) return callable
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
    const tokens = lexer.getAllTokens()
    const callables = callableTokens(tokens)
    const segments: Segment[] = []
    let offset = 0
    for (const token of tokens) {
        const text = code.slice(token.start, token.stop + 1)
        const kind = tokenKind(token.type, callables.get(token))
        if (!kind) continue

        // Preserve skipped whitespace and incomplete input between colored tokens.
        if (offset < token.start) segments.push({ text: code.slice(offset, token.start) })
        segments.push({ text, kind })
        offset = token.stop + 1
    }
    if (offset < code.length) segments.push({ text: code.slice(offset) })
    return segments
}

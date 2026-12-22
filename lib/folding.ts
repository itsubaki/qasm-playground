export type FoldRange = {
    line: number
    start: number
    end: number
    lastLine: number
}

// Ignore braces and declaration keywords in comments, strings and annotations.
export function foldRanges(code: string): FoldRange[] {
    const tokens = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"?|^[ \t]*(?:#?pragma\b|@[\w.]+)[^\n]*|[\p{L}\p{N}_]+|[{};]/gmu
    const stack: (number | undefined)[] = []
    const ranges: FoldRange[] = []
    let declaration: number | undefined
    for (const match of code.matchAll(tokens)) {
        const token = match[0]
        if (token === "gate" || token === "def") declaration = match.index
        else if (token === ";") declaration = undefined
        else if (token === "{") {
            stack.push(declaration)
            declaration = undefined
        } else if (token === "}") {
            const header = stack.pop()
            if (header === undefined) continue
            const start = code.indexOf("\n", header)
            if (start === -1 || start >= match.index) continue
            const nextLine = code.indexOf("\n", match.index)
            const lineEnd = nextLine === -1 ? code.length : nextLine
            // Keep a closing line visible if it also contains another statement.
            const end = /^\s*(?:\/\/.*)?$/.test(code.slice(match.index + 1, lineEnd))
                ? lineEnd : code.lastIndexOf("\n", match.index)
            if (end <= start) continue
            ranges.push({
                line: code.slice(0, header).split("\n").length,
                start,
                end,
                lastLine: code.slice(0, end).split("\n").length,
            })
        }
    }
    return ranges.sort((a, b) => a.start - b.start || b.end - a.end)
}

export function foldedView(code: string, ranges: FoldRange[]) {
    const hidden: (FoldRange & { position: number })[] = []
    let text = ""
    let offset = 0
    for (const range of ranges) {
        if (range.start < offset) continue
        text += code.slice(offset, range.start)
        hidden.push({ ...range, position: text.length })
        offset = range.end
    }
    text += code.slice(offset)

    function sourceOffset(position: number, afterFold = false) {
        let result = position
        for (const range of hidden) {
            if (range.position > position || (!afterFold && range.position === position)) break
            result += range.end - range.start
        }
        return result
    }

    function visibleOffset(position: number) {
        let result = position
        for (const range of hidden) {
            if (range.start >= position) break
            result -= Math.min(position, range.end) - range.start
        }
        return result
    }

    const lines = Array.from({ length: code.split("\n").length }, (_, i) => i + 1)
        .filter(line => !hidden.some(range => line > range.line && line <= range.lastLine))
    return { text, lines, hidden, sourceOffset, visibleOffset }
}

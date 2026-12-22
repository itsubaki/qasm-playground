import { Textarea } from "@/components/ui/textarea"
import { useSearchParams } from "next/navigation"
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react"
import { cn } from "@/lib/utils"
import { ChevronDown, ChevronRight } from "lucide-react"
import { foldRanges, foldedView } from "@/lib/folding"

const font = { fontFamily: 'Monaco, "Menlo", "Ubuntu Mono", "Consolas", "Courier New", monospace' }
const typography = "text-base leading-6 md:text-sm md:leading-5 lg:text-sm lg:leading-5"
const colors = {
    keyword: "text-purple-700 dark:text-purple-300",
    type: "text-teal-700 dark:text-teal-300",
    gate: "text-blue-700 dark:text-blue-300",
    subroutine: "text-blue-700 dark:text-blue-300",
    literal: "text-orange-700 dark:text-orange-300",
    string: "text-green-700 dark:text-green-300",
    comment: "text-gray-500 dark:text-gray-400",
}

export function Editor({
    code,
    setCode,
    errorLine,
    ref,
}: {
    code: string,
    setCode: (code: string) => void,
    errorLine?: number,
    ref?: Ref<{ jumpToLine: (line: number) => void }>,
}) {
    const enabled = useSearchParams()?.get("highlight") === "true"
    const [lexer, setLexer] = useState<typeof import("@/lib/highlight") | null>(null)
    useEffect(() => {
        if (enabled && !lexer) {
            import("@/lib/highlight").then(setLexer).catch(console.error)
        }
    }, [enabled, lexer])

    const ranges = useMemo(() => foldRanges(code), [code])
    const [folds, setFolds] = useState<{ code: string, starts: number[] }>({ code, starts: [] })
    const collapsed = folds.code === code ? folds.starts : []
    const view = useMemo(() => foldedView(code, ranges.filter(range => collapsed.includes(range.start))), [code, ranges, collapsed])
    const pendingSelection = useRef<{ start: number, end: number, line?: number } | null>(null)
    const chord = useRef(false)

    const highlightRef = useRef<HTMLPreElement>(null)
    const highlighted = useMemo(() => enabled && lexer && lexer.highlight(view.text).map(({ text, kind }, index) =>
        kind ? <span key={index} className={colors[kind]}>{text}</span> : text
    ), [view.text, enabled, lexer])
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const lineNumbersRef = useRef<HTMLDivElement>(null)
    const indent = "    "

    const scroll = () => {
        if (textareaRef.current && lineNumbersRef.current) {
            const { scrollTop, scrollLeft } = textareaRef.current
            lineNumbersRef.current.scrollTop = scrollTop
            if (highlightRef.current) {
                highlightRef.current.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`
            }
        }
    }

    // The textarea may already be scrolled when the lexer finishes loading.
    useLayoutEffect(scroll, [enabled, lexer])

    useLayoutEffect(() => {
        const selection = pendingSelection.current
        const textarea = textareaRef.current
        if (!selection || !textarea) return
        pendingSelection.current = null
        textarea.setSelectionRange(view.visibleOffset(selection.start), view.visibleOffset(selection.end))
        if (selection.line !== undefined) {
            textarea.focus()
            textarea.scrollTop = view.lines.indexOf(selection.line) * parseFloat(getComputedStyle(textarea).lineHeight)
        }
        scroll()
    }, [view])

    useImperativeHandle(ref, () => ({
        jumpToLine(line) {
            const lines = code.split("\n")
            const start = lines.slice(0, line - 1).reduce((offset, text) => offset + text.length + 1, 0)
            pendingSelection.current = { start, end: start + (lines[line - 1]?.length ?? 0), line }
            setFolds({ code, starts: collapsed.filter(start => !ranges.some(range =>
                range.start === start && line > range.line && line <= range.lastLine
            )) })
        },
    }))

    function changeFolds(starts: number[]) {
        const textarea = textareaRef.current
        if (textarea) {
            pendingSelection.current = {
                start: view.sourceOffset(textarea.selectionStart),
                end: view.sourceOffset(textarea.selectionEnd),
            }
        }
        setFolds({ code, starts })
    }

    function replaceVisible(start: number, end: number, replacement: string, includeEndFold = start === 0 && end === view.text.length) {
        const sourceStart = view.sourceOffset(start, start !== end)
        const sourceEnd = view.sourceOffset(end, start !== end && includeEndFold)
        const nextCode = code.slice(0, sourceStart) + replacement + code.slice(sourceEnd)
        const shift = replacement.length - (sourceEnd - sourceStart)
        const starts = collapsed.flatMap(position => {
            if (position === sourceStart && replacement.includes("\n")) return []
            if (position >= sourceEnd) return [position + shift]
            if (position < sourceStart) return [position]
            return []
        })
        setFolds({ code: nextCode, starts })
        pendingSelection.current = { start: sourceStart + replacement.length, end: sourceStart + replacement.length }
        setCode(nextCode)
    }

    function handleChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
        const next = event.target.value
        if (!view.hidden.length) {
            setCode(next)
            return
        }
        // Use the caret to disambiguate edits around repeated characters.
        let start = 0
        const caret = event.target.selectionEnd
        while (start < caret && start < view.text.length && view.text[start] === next[start]) start++
        let end = view.text.length
        let nextEnd = next.length
        while (end > start && nextEnd > Math.max(start, caret) && view.text[end - 1] === next[nextEnd - 1]) {
            end--
            nextEnd--
        }
        replaceVisible(start, end, next.slice(start, nextEnd))
    }

    function handleClipboard(event: React.ClipboardEvent<HTMLTextAreaElement>, cut: boolean) {
        if (!view.hidden.length) return
        const { selectionStart, selectionEnd } = event.currentTarget
        if (selectionStart === selectionEnd) return
        event.preventDefault()
        const includeEndFold = selectionEnd === view.text.length
        event.clipboardData.setData("text/plain", code.slice(
            view.sourceOffset(selectionStart, true),
            view.sourceOffset(selectionEnd, includeEndFold),
        ))
        if (cut) replaceVisible(selectionStart, selectionEnd, "", includeEndFold)
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        const modifier = event.metaKey || event.ctrlKey
        const key = event.key.toLowerCase()
        if (modifier && key === "k") {
            event.preventDefault()
            chord.current = true
            return
        }
        if (chord.current && key !== "meta" && key !== "control") {
            chord.current = false
            if (modifier && (key === "0" || key === "j")) {
                event.preventDefault()
                changeFolds(key === "0" ? ranges.map(range => range.start) : [])
                return
            }
        }

        if (event.key === "Escape") {
            event.currentTarget.blur()
            return
        }

        if (event.key == "Tab") {
            event.preventDefault()
            const textarea = event.currentTarget
            const { selectionStart, selectionEnd } = textarea
            if (view.hidden.length) {
                replaceVisible(selectionStart, selectionEnd, indent)
                return
            }
            const nextCode = `${code.slice(0, selectionStart)}${indent}${code.slice(selectionEnd)}`
            setCode(nextCode)

            requestAnimationFrame(() => {
                textarea.selectionStart = selectionStart + indent.length
                textarea.selectionEnd = selectionStart + indent.length
            })
            return
        }
    }

    return (
        <div className={cn(
            "relative flex-1 grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden",
            "min-h-0 border rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 dark:ring-offset-gray-800",
            "border-gray-300",
            "dark:border-gray-600",
        )}>
            <div ref={lineNumbersRef} className={cn(
                "px-2 py-2 flex-shrink-0 text-right",
                "select-none overflow-hidden scrollbar-hide",
                "bg-gray-50",
                "dark:bg-gray-900",
            )}>
                {view.lines.map((num) => {
                    const range = ranges.find(range => range.line === num)
                    const folded = range && collapsed.includes(range.start)
                    const hasError = num === errorLine || (folded && errorLine !== undefined && errorLine > num && errorLine <= range.lastLine)
                    const className = cn(
                        typography,
                        "min-w-[3ch]",
                        "font-mono",
                        "text-gray-500",
                        "dark:text-gray-400",
                        "flex items-center justify-end gap-1",
                        hasError && "rounded bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
                    )
                    return range ? (
                        <button key={num} type="button" className={cn(className, "w-full rounded hover:bg-gray-200 dark:hover:bg-gray-700")}
                            aria-label={`${folded ? "Expand" : "Fold"} line ${num}`} aria-expanded={!folded}
                            onMouseDown={event => event.preventDefault()}
                            onClick={() => changeFolds(folded ? collapsed.filter(start => start !== range.start) : [...collapsed, range.start])}>
                            {num}{folded ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
                        </button>
                    ) : (
                        <div key={num} aria-hidden="true" className={className}>
                            {num}{ranges.length > 0 && <span className="w-3" />}
                        </div>
                    )
                })}
            </div>

            {highlighted && (
                <div aria-hidden="true" className="pointer-events-none col-start-2 row-start-1 overflow-hidden bg-white dark:bg-gray-900 forced-colors:invisible">
                    <pre ref={highlightRef} style={font} className={cn(
                        typography, "whitespace-pre px-3 py-2 text-gray-900 dark:text-white",
                    )}>{highlighted}</pre>
                </div>
            )}
            <Textarea
                id="code-editor"
                aria-label="OpenQASM code"
                aria-describedby="editor-help"
                aria-invalid={!!errorLine}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                ref={textareaRef}
                rows={20}
                value={view.text}
                onChange={handleChange}
                onBlur={() => { chord.current = false }}
                onCopy={event => handleClipboard(event, false)}
                onCut={event => handleClipboard(event, true)}
                onKeyDown={handleKeyDown}
                onScroll={scroll}
                placeholder="Enter your OpenQASM code here..."
                style={font}
                className={cn(
                    typography,
                    "relative col-start-2 row-start-1 whitespace-pre overflow-x-auto overflow-y-auto resize-none",
                    "font-mono",
                    "border-0 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0",
                    "placeholder-gray-500 dark:placeholder-gray-400",
                    highlighted
                        ? "bg-transparent text-transparent caret-gray-900 dark:caret-white selection:bg-blue-400/30 forced-colors:text-[CanvasText]"
                        : "bg-white text-gray-900 dark:bg-gray-900 dark:text-white",
                )}
            />
        </div>
    )
}

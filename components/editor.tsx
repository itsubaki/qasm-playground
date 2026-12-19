import { Textarea } from "@/components/ui/textarea"
import { useSearchParams } from "next/navigation"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"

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
}: {
    code: string,
    setCode: (code: string) => void,
    errorLine?: number,
}) {
    const enabled = useSearchParams()?.get("highlight") === "true"
    const [lexer, setLexer] = useState<typeof import("@/lib/highlight") | null>(null)
    useEffect(() => {
        if (enabled && !lexer) {
            import("@/lib/highlight").then(setLexer).catch(console.error)
        }
    }, [enabled, lexer])

    const highlightRef = useRef<HTMLPreElement>(null)
    const highlighted = useMemo(() => enabled && lexer && lexer.highlight(code).map(({ text, kind }, index) =>
        kind ? <span key={index} className={colors[kind]}>{text}</span> : text
    ), [code, enabled, lexer])
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const lineNumbersRef = useRef<HTMLDivElement>(null)
    const lineNumbers = useMemo(() => Array.from({ length: code.split("\n").length }, (_, i) => i + 1), [code])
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

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Escape") {
            event.currentTarget.blur()
            return
        }

        if (event.key == "Tab") {
            event.preventDefault()
            const textarea = event.currentTarget
            const { selectionStart, selectionEnd } = textarea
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
            <div ref={lineNumbersRef} aria-hidden="true" className={cn(
                "px-2 py-2 flex-shrink-0 text-right",
                "select-none overflow-hidden scrollbar-hide",
                "bg-gray-50",
                "dark:bg-gray-900",
            )}>
                {lineNumbers.map((num) => (
                    <div key={num} className={cn(
                        typography,
                        "min-w-[3ch]",
                        "font-mono",
                        "text-gray-500",
                        "dark:text-gray-400",
                        num === errorLine && "rounded bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
                    )}>
                        {num}
                    </div>
                ))}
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
                value={code}
                onChange={(e) => setCode(e.target.value)}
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

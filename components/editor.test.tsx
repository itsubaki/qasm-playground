import { render, screen, fireEvent, createEvent, waitFor } from "@testing-library/react"
import { afterEach, describe, it, expect, vi } from "vitest"
import { Editor } from "./editor"
import { useState } from "react"

vi.mock("next/navigation", () => ({
    useSearchParams: () => new URLSearchParams(window.location.search),
}))

describe("Editor", () => {
    afterEach(() => window.history.replaceState(null, "", "/"))

    it.each(["", "?highlight", "?highlight=false", "?highlight=1", "?highlight=True"])(
        "keeps plain text for %s", query => {
            window.history.replaceState(null, "", "/" + query)
            const { container } = render(<Editor code="h q;" setCode={vi.fn()} />)
            expect(container.querySelector("pre")).toBeNull()
            expect(screen.getByRole("textbox")).not.toHaveClass("text-transparent")
        }
    )

    it("renders correct line numbers", () => {
        render(
            <Editor
                code={"line1\nline2\nline3"}
                setCode={() => { }}
            />
        )

        expect(screen.getByText("1")).toBeInTheDocument()
        expect(screen.getByText("2")).toBeInTheDocument()
        expect(screen.getByText("3")).toBeInTheDocument()
    })

    it("folds declaration bodies, preserving original line numbers and source", () => {
        const code = "gate g q {\n    h q;\n}\n// def fake() {\ndef f() {\n    if (true) {\n        return;\n    }\n}\ng q;"
        const setCode = vi.fn()
        render(<Editor code={code} setCode={setCode} />)
        const textarea = screen.getByRole("textbox")
        fireEvent.click(screen.getByRole("button", { name: "Fold line 1" }))
        expect(textarea).toHaveValue("gate g q {\n// def fake() {\ndef f() {\n    if (true) {\n        return;\n    }\n}\ng q;")
        expect(screen.queryByText("2")).not.toBeInTheDocument()
        expect(screen.getByRole("button", { name: "Fold line 5" })).toBeInTheDocument()
        fireEvent.keyDown(textarea, { key: "k", metaKey: true })
        fireEvent.keyDown(textarea, { key: "0", metaKey: true })
        expect(textarea).toHaveValue("gate g q {\n// def fake() {\ndef f() {\ng q;")
        expect(screen.getByText("10")).toBeInTheDocument()
        fireEvent.keyDown(textarea, { key: "k", metaKey: true })
        fireEvent.keyDown(textarea, { key: "j", metaKey: true })
        expect(textarea).toHaveValue(code)
        expect(setCode).not.toHaveBeenCalled()
    })

    it("preserves folded source when editing visible lines", () => {
        const initial = "gate g q {\n    h q;\n}\ng q;"
        function ControlledEditor() {
            const [code, setCode] = useState(initial)
            return <Editor code={code} setCode={setCode} />
        }
        render(<ControlledEditor />)
        const textarea = screen.getByRole("textbox")
        fireEvent.click(screen.getByRole("button", { name: "Fold line 1" }))
        fireEvent.change(textarea, { target: { value: "gate g q {\ng r;", selectionEnd: 14 } })
        expect(screen.getByRole("button", { name: "Expand line 1" })).toBeInTheDocument()
        fireEvent.click(screen.getByRole("button", { name: "Expand line 1" }))
        expect(textarea).toHaveValue("gate g q {\n    h q;\n}\ng r;")
    })

    it("folds consecutive full-line comments and keeps their first line visible", () => {
        const code = "// Header\n// More detail\n// Last detail\n\n// Single line\ngate g q {\n    // Inner comment\n    // More detail\n    h q; // Inline comment\n    x q; // Another inline comment\n}"
        const setCode = vi.fn()
        render(<Editor code={code} setCode={setCode} />)
        const textarea = screen.getByRole("textbox")
        fireEvent.click(screen.getByRole("button", { name: "Fold line 1" }))
        expect(textarea).toHaveValue(code.replace("\n// More detail\n// Last detail", ""))
        expect(screen.queryByText("2")).not.toBeInTheDocument()
        expect(screen.queryByRole("button", { name: "Fold line 5" })).not.toBeInTheDocument()
        expect(screen.queryByRole("button", { name: "Fold line 9" })).not.toBeInTheDocument()
        fireEvent.click(screen.getByRole("button", { name: "Fold line 7" }))
        expect(textarea).toHaveValue(code.replace("\n// More detail\n// Last detail", "").replace("\n    // More detail", ""))
        fireEvent.click(screen.getByRole("button", { name: "Expand line 1" }))
        expect(textarea).toHaveValue(code.replace("\n    // More detail", ""))
        fireEvent.keyDown(textarea, { key: "k", metaKey: true })
        fireEvent.keyDown(textarea, { key: "0", metaKey: true })
        expect(textarea).toHaveValue("// Header\n\n// Single line\ngate g q {")
        fireEvent.keyDown(textarea, { key: "k", metaKey: true })
        fireEvent.keyDown(textarea, { key: "j", metaKey: true })
        expect(textarea).toHaveValue(code)
        expect(setCode).not.toHaveBeenCalled()
    })

    it("does not fold apparent line comments inside block comments", () => {
        render(<Editor code={"/*\n// first\n// second\n*/\n// real comment\n// another"} setCode={vi.fn()} />)
        expect(screen.queryByRole("button", { name: "Fold line 2" })).not.toBeInTheDocument()
        expect(screen.getByRole("button", { name: "Fold line 5" })).toBeInTheDocument()
    })

    it("calls setCode when text is entered", () => {
        const setCode = vi.fn()

        render(
            <Editor
                code=""
                setCode={setCode}
            />
        )

        const textarea = screen.getByPlaceholderText("Enter your OpenQASM code here...")
        fireEvent.change(textarea, { target: { value: "hello" } })
        expect(setCode).toHaveBeenCalledWith("hello")
    })

    it("inserts indentation when Tab is pressed", () => {
        const setCode = vi.fn()

        render(
            <Editor
                code={"OPENQASM 3.0;"}
                setCode={setCode}
            />
        )

        const textarea = screen.getByRole("textbox") as HTMLTextAreaElement
        textarea.setSelectionRange(0, 0)

        fireEvent.keyDown(textarea, { key: "Tab", code: "Tab" })

        expect(setCode).toHaveBeenCalledWith("    OPENQASM 3.0;")
    })

    it("removes focus when Escape is pressed", () => {
        render(
            <Editor
                code={"OPENQASM 3.0;"}
                setCode={() => { }}
            />
        )

        const textarea = screen.getByRole("textbox") as HTMLTextAreaElement
        textarea.focus()

        expect(document.activeElement).toBe(textarea)

        fireEvent.keyDown(textarea, { key: "Escape", code: "Escape" })

        expect(document.activeElement).not.toBe(textarea)
    })

    it("does nothing for keys other than Escape and Tab", () => {
        const setCode = vi.fn()

        render(
            <Editor
                code={"OPENQASM 3.0;"}
                setCode={setCode}
            />
        )

        const textarea = screen.getByRole("textbox") as HTMLTextAreaElement
        textarea.focus()

        const event = createEvent.keyDown(textarea, { key: "Enter", code: "Enter" })
        fireEvent(textarea, event)

        expect(setCode).not.toHaveBeenCalled()
        expect(document.activeElement).toBe(textarea)
        expect(event.defaultPrevented).toBe(false)
    })

    it("renders the editor with a 20-row minimum height", () => {
        render(
            <Editor
                code=""
                setCode={() => { }}
            />
        )

        expect(screen.getByRole("textbox")).toHaveAttribute("rows", "20")
    })

    it("syncs line numbers and the highlight layer with textarea scrolling", async () => {
        window.history.replaceState(null, "", "/?highlight=true")
        render(
            <Editor
                code={"a\nb\nc\nd\ne\nf\ng"}
                setCode={() => { }}
            />
        )

        const textarea = screen.getByRole("textbox")
        const lineNumbers = textarea.parentElement!.querySelector("div")
        await waitFor(() => expect(textarea).toHaveClass("text-transparent"))
        const pre = textarea.parentElement!.querySelector("pre")!
        fireEvent.scroll(textarea, { target: { scrollTop: 120, scrollLeft: 32 } })
        expect(pre.style.transform).toBe("translate(-32px, -120px)")
        expect(lineNumbers!.scrollTop).toBe(120)
    })

    it("updates the highlighted source without exposing a second editor", async () => {
        window.history.replaceState(null, "", "/p/example?x=1&highlight=true")
        const { container, rerender } = render(<Editor code="h q;" setCode={vi.fn()} />)
        await waitFor(() => expect(container.querySelector("pre")).toBeInTheDocument())
        const pre = container.querySelector("pre")!
        expect(pre.parentElement).toHaveAttribute("aria-hidden", "true")
        expect(pre.querySelector("span")?.textContent).toBe("h")

        const code = "measure q; // <b>test</b>\n"
        rerender(<Editor code={code} setCode={vi.fn()} />)
        expect(pre.textContent).toBe(code)
        expect(pre.querySelector("b")).toBeNull()
        expect(screen.getByRole("textbox")).toHaveValue(code)
    })

    it("includes dark mode styles", () => {
        render(
            <Editor
                code=""
                setCode={() => { }}
            />
        )

        const container = screen.getByRole("textbox").parentElement!
        expect(container.className).toContain("dark:border-gray-600")
    })

    it("uses 16px typography on mobile and keeps desktop editor sizing", () => {
        render(
            <Editor
                code={"line1\nline2"}
                setCode={() => { }}
            />
        )

        const textarea = screen.getByRole("textbox")
        const lineNumber = screen.getByText("1")

        expect(textarea.className).toContain("text-base")
        expect(textarea.className).toContain("leading-6")
        expect(textarea.className).toContain("lg:text-sm")
        expect(textarea.className).toContain("lg:leading-5")
        expect(lineNumber.className).toContain("text-base")
        expect(lineNumber.className).toContain("leading-6")
        expect(lineNumber.className).toContain("lg:text-sm")
        expect(lineNumber.className).toContain("lg:leading-5")
    })
})

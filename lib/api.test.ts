import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { NextRequest } from "next/server"
import { simulate, share, edit, validate, format } from "./api"

describe("call", () => {
    beforeEach(() => {
        global.fetch = vi.fn()
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.spyOn(console, "error").mockImplementation(() => { })
    })

    it("forwards format code and returns the formatted source", async () => {
        vi.mocked(global.fetch).mockResolvedValueOnce(Response.json({ code: "qubit q;\n" }))
        const response = await format(new NextRequest("http://localhost:3000/api/format", {
            method: "POST",
            body: JSON.stringify({ code: "qubit   q;" }),
        }))
        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({ code: "qubit q;\n" })
        expect(global.fetch).toHaveBeenCalledWith(
            "https://example.com/quasar.v1.QuasarService/Format",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: "qubit   q;" }),
            },
        )
    })

    it("returns error when required key is missing", async () => {
        const req = new NextRequest("http://localhost:3000/api/simulate", {
            method: "POST",
            body: JSON.stringify({}),
        })

        const response = await simulate(req)
        const data = await response.json()

        expect(response.status).toBe(400)
        expect(data).toEqual({ error: "code is required" })
    })

    it("successfully forwards request and returns response", async () => {
        const mockResult = { states: [] }
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response(JSON.stringify(mockResult), {
                status: 200,
                headers: { "content-type": "application/json" },
            })
        )

        const req = new NextRequest("http://localhost:3000/api/simulate", {
            method: "POST",
            headers: {
                "x-real-ip": "203.0.113.1",
                "user-agent": "Quasar test client",
            },
            body: JSON.stringify({ code: "test code" }),
        })

        const response = await simulate(req)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual(mockResult)
        expect(global.fetch).toHaveBeenCalledWith(
            "https://example.com/quasar.v1.QuasarService/Simulate",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Quasar-Client-IP": "203.0.113.1",
                    "User-Agent": "Quasar test client",
                },
                body: JSON.stringify({ code: "test code" }),
            }
        )
    })

    it("handles 400 error from service", async () => {
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response("Invalid request", {
                status: 400,
            })
        )

        const req = new NextRequest("http://localhost:3000/api/edit", {
            method: "POST",
            body: JSON.stringify({ id: "test-id" }),
        })

        const response = await edit(req)
        const data = await response.json()

        expect(response.status).toBe(400)
        expect(data).toEqual({ error: "Invalid request" })
    })

    it("handles 503 error from service", async () => {
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response("", {
                status: 503,
            })
        )

        const req = new NextRequest("http://localhost:3000/api/share", {
            method: "POST",
            body: JSON.stringify({ code: "test code" }),
        })

        const response = await share(req)
        const data = await response.json()

        expect(response.status).toBe(503)
        expect(data).toEqual({ error: "Service Unavailable" })
    })

    it("handles other HTTP errors with 500 status and upstream body", async () => {
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response("", {
                status: 404,
            })
        )

        const req = new NextRequest("http://localhost:3000/api/simulate", {
            method: "POST",
            body: JSON.stringify({ code: "test code" }),
        })

        const response = await simulate(req)
        const data = await response.json()

        expect(response.status).toBe(500)
        expect(data).toEqual({ error: "" })
    })

    it("handles network errors", async () => {
        vi.mocked(global.fetch).mockRejectedValueOnce(new Error("Network failure"))

        const req = new NextRequest("http://localhost:3000/api/simulate", {
            method: "POST",
            body: JSON.stringify({ code: "test code" }),
        })

        const response = await simulate(req)
        const data = await response.json()

        expect(response.status).toBe(500)
        expect(data).toEqual({ error: "Network failure" })
    })

    it("handles non-Error exceptions", async () => {
        vi.mocked(global.fetch).mockRejectedValueOnce("String error")

        const req = new NextRequest("http://localhost:3000/api/simulate", {
            method: "POST",
            body: JSON.stringify({ code: "test code" }),
        })

        const response = await simulate(req)
        const data = await response.json()

        expect(response.status).toBe(500)
        expect(data).toEqual({ error: "Internal server error" })
    })

    it("handles Edit path with Id key", async () => {
        const mockResult = { code: "result code" }
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response(JSON.stringify(mockResult), {
                status: 200,
                headers: { "content-type": "application/json" },
            })
        )

        const req = new NextRequest("http://localhost:3000/api/edit", {
            method: "POST",
            body: JSON.stringify({ id: "abc123" }),
        })

        const response = await edit(req)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual(mockResult)
        expect(global.fetch).toHaveBeenCalledWith(
            "https://example.com/quasar.v1.QuasarService/Edit",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: "abc123" }),
            }
        )
    })

    it("handles Share path with Code key", async () => {
        const mockResult = { id: "xyz789" }
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response(JSON.stringify(mockResult), {
                status: 200,
                headers: { "content-type": "application/json" },
            })
        )

        const req = new NextRequest("http://localhost:3000/api/share", {
            method: "POST",
            body: JSON.stringify({ code: "shared code" }),
        })

        const response = await share(req)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual(mockResult)
        expect(global.fetch).toHaveBeenCalledWith(
            "https://example.com/quasar.v1.QuasarService/Share",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: "shared code" }),
            }
        )
    })

    it("returns valid true for valid code", async () => {
        const mockResult = { valid: true }
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response(JSON.stringify(mockResult), {
                status: 200,
                headers: { "content-type": "application/json" },
            })
        )

        const req = new NextRequest("http://localhost:3000/api/validate", {
            method: "POST",
            body: JSON.stringify({ code: "qubit q;" }),
        })

        const response = await validate(req)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual(mockResult)
        expect(global.fetch).toHaveBeenCalledWith(
            "https://example.com/quasar.v1.QuasarService/Validate",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: "qubit q;" }),
            }
        )
    })

    it("returns valid false and error info for invalid code", async () => {
        const mockResult = {
            valid: false,
            line: 1,
            column: 8,
            message: "mismatched input ';' expecting ']'"
        }
        vi.mocked(global.fetch).mockResolvedValueOnce(
            new Response(JSON.stringify(mockResult), {
                status: 200,
                headers: { "content-type": "application/json" },
            })
        )

        const req = new NextRequest("http://localhost:3000/api/validate", {
            method: "POST",
            body: JSON.stringify({ code: "qubit[ q;" }),
        })

        const response = await validate(req)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual(mockResult)
    })

    it('should return 500 if SERVICE_URL is not set', async () => {
        delete process.env.GOOGLE_CLOUD_SERVICE_URL

        const req = {
            json: async () => ({ id: '123' }),
        } as unknown as NextRequest

        const res = await edit(req)
        const data = await res.json()

        expect(res.status).toBe(500)
        expect(data).toEqual({ error: 'GOOGLE_CLOUD_SERVICE_URL is not set' })
    })
})

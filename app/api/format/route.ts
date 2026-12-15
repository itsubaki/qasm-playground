import { type NextRequest } from "next/server"
import { format } from "@/lib/api"

export async function POST(req: NextRequest) {
    return format(req)
}

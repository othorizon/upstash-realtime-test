import { realtime } from "@/lib/realtime"
import { NextRequest } from "next/server"

// Store push task state (for demo only, use database or Redis in production)
let pushInterval: NodeJS.Timeout | null = null
let currentId = 0

// Generate random length content
function generateRandomContent(minLength: number = 3000, maxLength: number = 5000): string {
    const length = Math.floor(Math.random() * (maxLength - minLength + 1)) + minLength
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 "
    let content = ""
    for (let i = 0; i < length; i++) {
        content += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return content
}
const channel = realtime.channel("temp:data-stream")
export async function POST(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get("action")

    // Get content length range from query parameters
    const minLength = parseInt(searchParams.get("minLength") || "3000")
    const maxLength = parseInt(searchParams.get("maxLength") || "5000")

    if (action === "start") {
        // Stop existing push if already running
        if (pushInterval) {
            clearInterval(pushInterval)
        }

        // Reset ID counter
        currentId = 0

        // Start push task
        pushInterval = setInterval(async () => {
            currentId++
            const data = {
                id: currentId,
                timestamp: Date.now(),
                content: generateRandomContent(minLength, maxLength),
            }

            try {
                await channel.emit("data.push", data)
                console.log(`Pushed data: ID=${data.id}, timestamp=${data.timestamp}`)
            } catch (error) {
                console.error("Push failed:", error)
            }
        }, 1000)

        return Response.json({ success: true, message: "Streaming started" })
    } else if (action === "stop") {
        // Stop pushing
        if (pushInterval) {
            clearInterval(pushInterval)
            pushInterval = null
        }

        return Response.json({ success: true, message: "Streaming stopped" })
    }

    return Response.json({ success: false, message: "Invalid action" }, { status: 400 })
}

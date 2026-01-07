import { Realtime, InferRealtimeEvents } from "@upstash/realtime"
import { Redis } from "@upstash/redis"
import { z } from "zod"

// 创建 Redis 实例
const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

// 定义事件数据结构
const schema = {
    data: {
        push: z.object({
            id: z.number(),
            timestamp: z.number(),
            content: z.string(),
        }),
    },
}

// Create server-side Realtime instance
export const realtime = new Realtime({
    schema,
    redis,
    history: {
        maxLength: 100,
        expireAfterSecs: 60 * 5
    }
})

export type RealtimeEvents = InferRealtimeEvents<typeof realtime>

"use client"

import { createRealtime } from "@upstash/realtime/client"
import type { RealtimeEvents } from "./realtime"

// Create client-side useRealtime hook
export const { useRealtime } = createRealtime<RealtimeEvents>()

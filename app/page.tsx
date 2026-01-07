"use client"

import { useRealtime } from "@/lib/realtime-client"
import { useState, useRef, useEffect } from "react"

interface DataItem {
  id: number
  timestamp: number
  content: string
}

export default function Page() {
  const [messages, setMessages] = useState<DataItem[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [alerts, setAlerts] = useState<string[]>([])
  const [minLength, setMinLength] = useState(3000)
  const [maxLength, setMaxLength] = useState(5000)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Subscribe to realtime data
  const { status } = useRealtime({
    channels: ["temp:data-stream"],
    events: ["data.push"],
    // enabled: isRunning,
    enabled: true,
    onData({ data }) {
      setMessages((prev) => {
        const newMessages = [...prev, data]

        // Check ID continuity
        const lastId = prev.length > 0 ? prev[prev.length - 1].id : 0
        if (data.id !== lastId + 1) {
          const alert = `ID discontinuity detected: expected ${lastId + 1}, received ${data.id}`
          setAlerts((prevAlerts) => [...prevAlerts, alert])
        }

        return newMessages
      })
    },
  })

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Start pushing
  const handleStart = async () => {
    try {
      setMessages([])
      setAlerts([])
      const res = await fetch(`/api/push?action=start&minLength=${minLength}&maxLength=${maxLength}`, { method: "POST" })
      const result = await res.json()
      console.log(result.message)
      setIsRunning(true)
    } catch (error) {
      console.error("Failed to start:", error)
    }
  }

  // Stop pushing
  const handleStop = async () => {
    try {
      const res = await fetch("/api/push?action=stop", { method: "POST" })
      const result = await res.json()
      console.log(result.message)
      setIsRunning(false)
    } catch (error) {
      console.error("Failed to stop:", error)
    }
  }

  // Check if message ID is discontinuous
  const isIdDiscontinuous = (msg: DataItem, index: number) => {
    return msg.id !== (index === 0 ? 1 : messages[index - 1].id + 1)
  }

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8 overflow-hidden">
      <div className="max-w-[1800px] mx-auto">

        {/* Left-Right Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Side: Data Stream */}
          <div className="lg:col-span-2">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-2xl h-full">
              <h2 className="text-2xl font-bold text-white mb-4">Live Data Stream</h2>
              <div className="bg-black/30 rounded-xl p-4 h-[calc(100vh-250px)] overflow-y-auto custom-scrollbar">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-400 text-lg">
                    Waiting for data...
                  </div>
                ) : (
                  <div className="space-y-2">
                    {messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`p-4 rounded-lg border transition-all duration-300 hover:scale-[1.01] ${isIdDiscontinuous(msg, index)
                          ? "bg-red-500/20 border-red-500 shadow-lg shadow-red-500/50"
                          : "bg-slate-800/50 border-slate-700 hover:bg-slate-800"
                          }`}
                      >
                        <div className="grid grid-cols-12 gap-4 items-center">
                          <div className="col-span-1">
                            <span className="text-xs text-gray-400 block mb-1">ID</span>
                            <span className={`font-mono font-bold text-lg ${isIdDiscontinuous(msg, index) ? "text-red-300" : "text-blue-300"
                              }`}>
                              {msg.id}
                            </span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-xs text-gray-400 block mb-1">Time</span>
                            <span className="text-sm text-gray-300 font-mono">
                              {new Date(msg.timestamp).toLocaleTimeString("en-US")}
                            </span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-xs text-gray-400 block mb-1">Length</span>
                            <span className="text-sm text-purple-300 font-mono font-semibold">
                              {msg.content.length}
                            </span>
                          </div>
                          <div className="col-span-7">
                            <span className="text-xs text-gray-400 block mb-1">Content</span>
                            <span className="text-sm text-gray-200 break-all line-clamp-2">
                              {msg.content}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Side: Control Panel and Alerts */}
          <div className="lg:col-span-1 space-y-6 h-[calc(100vh-4rem)] flex flex-col">
            {/* Control Panel */}
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-2xl flex-shrink-0">
              <h3 className="text-xl font-bold text-white mb-4">Control Panel</h3>
              <div className="space-y-4">
                <button
                  onClick={handleStart}
                  disabled={isRunning}
                  className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-green-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-105"
                >
                  Start Streaming
                </button>
                <button
                  onClick={handleStop}
                  disabled={!isRunning}
                  className="w-full px-6 py-4 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-red-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-105"
                >
                  Stop Streaming
                </button>
              </div>

              {/* Parameters Section */}
              <div className="mt-6">
                <h4 className="text-sm font-semibold text-white mb-3">Content Length Parameters</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-2">Min Length</label>
                    <input
                      type="number"
                      value={minLength}
                      onChange={(e) => setMinLength(Number(e.target.value))}
                      disabled={isRunning}
                      className="w-full px-3 py-2 bg-black/30 border border-white/20 rounded-lg text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      min="100"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-2">Max Length</label>
                    <input
                      type="number"
                      value={maxLength}
                      onChange={(e) => setMaxLength(Number(e.target.value))}
                      disabled={isRunning}
                      className="w-full px-3 py-2 bg-black/30 border border-white/20 rounded-lg text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      min="100"
                    />
                  </div>
                </div>
              </div>

              {/* Status Information */}
              <div className="mt-6 space-y-3">
                <div className="bg-black/20 rounded-lg p-3">
                  <span className="text-xs text-gray-400 block mb-1">Connection Status</span>
                  <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${status === "connected"
                    ? "bg-green-500/20 text-green-300 border border-green-500/50"
                    : status === "connecting"
                      ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/50"
                      : "bg-gray-500/20 text-gray-300 border border-gray-500/50"
                    }`}>
                    {status === "connected" ? "Connected" : status === "connecting" ? "Connecting" : "Disconnected"}
                  </span>
                </div>
                <div className="bg-black/20 rounded-lg p-3">
                  <span className="text-xs text-gray-400 block mb-1">Messages Received</span>
                  <span className="text-2xl font-bold text-white">{messages.length}</span>
                  <span className="text-sm text-gray-400 ml-2">items</span>
                </div>
              </div>
            </div>

            {/* Alert Area */}
            {alerts.length > 0 && (
              <div className="bg-red-500/10 backdrop-blur-lg border border-red-500/50 rounded-2xl p-6 shadow-2xl flex-1 min-h-0 flex flex-col">
                <h3 className="text-xl font-bold text-red-300 mb-3 flex items-center gap-2 flex-shrink-0">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  Alerts
                </h3>
                <div className="space-y-2 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                  {alerts.map((alert, index) => (
                    <div key={index} className="bg-red-500/20 rounded-lg p-3 text-red-200 text-sm border border-red-500/30">
                      {alert}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

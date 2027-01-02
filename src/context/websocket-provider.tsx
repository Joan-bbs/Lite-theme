import { readRefreshSeconds, pauseHiddenRefresh } from "@/lib/theme-config"
import { SharedClient } from "@/hooks/use-rpc2"
import { isRpcAuthLossError } from "@/lib/rpc-auth"
import { readLiveStatusCache, writeLiveStatusCache } from "@/lib/live-status-cache"
import { getLiteNodes, normalizeLiteServerStatus } from "@/lib/utils"
import React, { useCallback, useEffect, useRef, useState } from "react"

import { WebSocketContext, WebSocketContextType } from "./websocket-context"

function liveStatusStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lastMessage, setLastMessage] = useState<{ data: string } | null>(() => readLiveStatusCache(liveStatusStorage()))
  const [connected, setConnected] = useState(false)
  const expires = useRef<number | undefined>(undefined)
  const activeRef = useRef(false)
  const requestRunningRef = useRef(false)
  const intervalIdRef = useRef<number | null>(null)

  const stopPolling = useCallback(() => {
    window.clearTimeout(expires.current)
    activeRef.current = false
    if (intervalIdRef.current != null) {
      window.clearInterval(intervalIdRef.current)
      intervalIdRef.current = null
    }
  }, [])

  const updateData = useCallback(async () => {
    if (!activeRef.current || requestRunningRef.current) return
    requestRunningRef.current = true

    try {
      const rpc2 = SharedClient()
      const [nodes, status] = await Promise.all([getLiteNodes(false), rpc2.call("common:getNodesLatestStatus", undefined, { timeout: 15000 })])
      if (!activeRef.current) return

      const message = { data: JSON.stringify(normalizeLiteServerStatus(status, nodes)) }
      writeLiveStatusCache(liveStatusStorage(), message.data)
      setLastMessage(message)
      setConnected(true)
      window.clearTimeout(expires.current)
      expires.current = window.setTimeout(() => setConnected(false), Math.max(15000, readRefreshSeconds("LiveRefreshSeconds") * 3000))
    } catch (error) {
      if (!activeRef.current) return
      setConnected(false)
      if (isRpcAuthLossError(error)) {
        stopPolling()
        try {
          SharedClient().pause()
        } catch {
          // Provider already tore down the client.
        }
        return
      }
      console.warn("加载服务器状态失败，等待下一轮：", error instanceof Error ? error.message : error)
    } finally {
      requestRunningRef.current = false
    }
  }, [stopPolling])

  useEffect(() => {
    activeRef.current = true
    const pause = pauseHiddenRefresh()
    const poll = () => {
      if (!pause || !document.hidden) void updateData()
    }
    poll()
    intervalIdRef.current = window.setInterval(poll, readRefreshSeconds("LiveRefreshSeconds") * 1000)
    if (pause) document.addEventListener("visibilitychange", poll)
    return () => {
      document.removeEventListener("visibilitychange", poll)
      stopPolling()
    }
  }, [stopPolling, updateData])

  const contextValue: WebSocketContextType = {
    lastMessage,
    connected,
  }

  return <WebSocketContext.Provider value={contextValue}>{children}</WebSocketContext.Provider>
}

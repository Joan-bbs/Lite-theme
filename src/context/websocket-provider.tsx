import { readRefreshSeconds, pauseHiddenRefresh } from "@/lib/theme-config"
import { SharedClient } from "@/hooks/use-rpc2"
import { isRpcAuthLossError } from "@/lib/rpc-auth"
import { readLiveStatusCache, writeLiveStatusCache } from "@/lib/live-status-cache"
import { getLiteNodes, normalizeLiteServerStatus } from "@/lib/utils"
import React, { useEffect, useState } from "react"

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
  const [retrying, setRetrying] = useState(false)

  useEffect(() => {
    const pause = pauseHiddenRefresh()
    const period = readRefreshSeconds("LiveRefreshSeconds") * 1000
    let active = true
    let generation = 0
    let running = false
    let lastStart = 0
    let retryTimer: number | undefined
    let watchdog: number | undefined
    let interval: number | undefined
    let hidden = document.hidden
    let notice: number | undefined

    function invalidate() {
      generation++
      window.clearTimeout(notice)
      running = false
      window.clearTimeout(watchdog)
      window.clearTimeout(retryTimer)
    }

    function stopPolling() {
      active = false
      invalidate()
      window.clearInterval(interval)
    }

    function failed() {
      setConnected(false)
      setRetrying(true)
      window.clearTimeout(retryTimer)
      retryTimer = window.setTimeout(() => void updateData(true), Math.min(period, 5000))
    }

    async function updateData(resume = false) {
      if (!active || running || (pause && document.hidden) || navigator.onLine === false) return
      window.clearTimeout(retryTimer)
      const id = ++generation
      lastStart = Date.now()
      running = true
      watchdog = window.setTimeout(() => {
        if (id !== generation) return
        invalidate()
        failed()
      }, 12000)
      try {
        const rpc = SharedClient()
        if (resume) rpc.probe()
        // A socket may still look open after sleep. Do not wait for it on resume.
        const [nodes, status] = await Promise.all([
          resume ? getLiteNodes(true, true) : getLiteNodes(false),
          resume
            ? rpc.callViaHTTP("common:getNodesLatestStatus", undefined, { timeout: 8000 })
            : rpc.call("common:getNodesLatestStatus", undefined, { timeout: 5000 }),
        ])
        if (id !== generation) return
        const message = { data: JSON.stringify(normalizeLiteServerStatus(status, nodes)) }
        writeLiveStatusCache(liveStatusStorage(), message.data)
        window.clearTimeout(notice)
        setLastMessage(message)
        setRetrying(false)
        setConnected(true)
      } catch (error) {
        if (id !== generation) return
        if (isRpcAuthLossError(error)) {
          stopPolling()
          SharedClient().pause()
          return
        }
        failed()
      } finally {
        if (id === generation) {
          window.clearTimeout(watchdog)
          running = false
        }
      }
    }

    function resume() {
      if (!active || (pause && document.hidden)) return
      invalidate()
      setConnected(false)
      notice = window.setTimeout(() => setRetrying(true), 600)
      void updateData(true)
    }

    function poll() {
      if (document.hidden !== hidden) {
        hidden = document.hidden
        if (!hidden) return resume()
        if (pause) invalidate()
      }
      if (!pause || !document.hidden) {
        if (lastStart && Date.now() - lastStart > period + 12000) return resume()
        void updateData()
      }
    }

    function offline() {
      invalidate()
      setConnected(false)
      setRetrying(true)
    }

    function onFocus() {
      if (!document.hidden && Date.now() - lastStart > Math.min(period, 1500)) resume()
    }

    function pageShow(event: PageTransitionEvent) {
      if (event.persisted) resume()
    }

    if (navigator.onLine === false) offline()
    else poll()
    interval = window.setInterval(poll, period)
    document.addEventListener("visibilitychange", poll)
    window.addEventListener("focus", onFocus)
    window.addEventListener("online", resume)
    window.addEventListener("offline", offline)
    window.addEventListener("pageshow", pageShow)
    return () => {
      document.removeEventListener("visibilitychange", poll)
      window.removeEventListener("focus", onFocus)
      window.removeEventListener("online", resume)
      window.removeEventListener("offline", offline)
      window.removeEventListener("pageshow", pageShow)
      stopPolling()
    }
  }, [])

  const contextValue: WebSocketContextType = {
    lastMessage,
    connected,
    retrying,
  }

  return <WebSocketContext.Provider value={contextValue}>{children}</WebSocketContext.Provider>
}

import assert from "node:assert/strict"
import test from "node:test"

import { LIVE_HOURS, historyMaxPoints, liveTimeLabel, historyRefetchMs, parseHistoryHours } from "../src/lib/history-range.ts"
import { readRefreshSeconds, pauseHiddenRefresh, readDefaultProbeChartHours, readHideEmptyProbeWindow, readHomeProbeTaskOverrides, readShowHomePacketLoss, readShowHomeReturnRoute, readShowMobileHomeOverview, readShowServerBandwidth, readShowServerRemainingValue, readThemeBoolean, serverBandwidthLabel, shouldShowHomeProbeWindow } from "../src/lib/theme-config.ts"

test("bandwidth display defaults off and ignores blank values", () => {
  assert.equal(readShowServerBandwidth(), false)
  assert.equal(readThemeBoolean("ShowServerBandwidth", false), false)
  assert.equal(serverBandwidthLabel("  1 Gbps  "), "1 Gbps")
  assert.equal(serverBandwidthLabel("   "), "")
  assert.equal(serverBandwidthLabel(undefined), "")
  assert.equal(readShowHomePacketLoss(), false)
  assert.equal(readShowServerRemainingValue(), true)
  assert.equal(readShowMobileHomeOverview(), false)
  assert.equal(readHideEmptyProbeWindow(), false)
  assert.equal(readShowHomeReturnRoute(), false)
  assert.equal(shouldShowHomeProbeWindow(0, false), true)
  assert.equal(shouldShowHomeProbeWindow(0, true), false)
  assert.equal(shouldShowHomeProbeWindow(2, true), true)
})

test("probe chart hours parse labels used by the theme setting", () => {
  assert.equal(parseHistoryHours(undefined), 1)
  assert.equal(parseHistoryHours(""), 1)
  assert.equal(parseHistoryHours("nope"), 1)
  assert.equal(parseHistoryHours("1h"), 1)
  assert.equal(parseHistoryHours("24h"), 24)
  assert.equal(parseHistoryHours("3d"), 72)
  assert.equal(parseHistoryHours("30d"), 720)
  assert.equal(parseHistoryHours(24), 24)
})

test("default probe chart hours follow the theme window setting", () => {
  const previous = globalThis.window
  const fake = { DefaultProbeChartHours: "24h" } as Window & typeof globalThis
  Object.defineProperty(globalThis, "window", { configurable: true, value: fake, writable: true })
  try {
    assert.equal(readDefaultProbeChartHours(), 24)
  } finally {
    Object.defineProperty(globalThis, "window", { configurable: true, value: previous, writable: true })
  }
})

test("homepage probe overrides follow the theme window setting", () => {
  const previous = globalThis.window
  const fake = { HomeProbeTasks: { "uuid-1": [4, 1, 2] } } as Window & typeof globalThis
  Object.defineProperty(globalThis, "window", { configurable: true, value: fake, writable: true })
  try {
    assert.deepEqual(readHomeProbeTaskOverrides(), { "uuid-1": [4, 1, 2] })
  } finally {
    Object.defineProperty(globalThis, "window", { configurable: true, value: previous, writable: true })
  }
})

test("independent refresh settings, hidden tabs and long ranges", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window")
  const fake: Record<string, unknown> = {}
  Object.defineProperty(globalThis, "window", { configurable: true, value: fake })
  try {
    assert.equal(readRefreshSeconds("LiveRefreshSeconds"), 3)
    assert.equal(readRefreshSeconds("NetworkRefreshSeconds"), 5)
    assert.equal(readRefreshSeconds("ResourceRefreshSeconds"), 5)
    assert.equal(pauseHiddenRefresh(), true)
    fake.LiveRefreshSeconds = "0"
    fake.ResourceRefreshSeconds = "15"
    fake.NetworkRefreshSeconds = 60
    fake.PauseHiddenRefresh = "false"
    assert.equal(pauseHiddenRefresh(), false)
    assert.equal(readRefreshSeconds("LiveRefreshSeconds"), 3)
    assert.equal(readRefreshSeconds("ResourceRefreshSeconds"), 15)
    assert.equal(readRefreshSeconds("NetworkRefreshSeconds"), 60)
    const hours = [1, 6, 12, 24, 72, 168, 720]
    assert.deepEqual(hours.map(h => historyRefetchMs(h, 5, true)), [5000, 10000, 15000, 30000, 60000, 120000, 300000])
    assert.equal(historyRefetchMs(6, 60, true), 60000)
    assert.equal(historyRefetchMs(720, 5, false), 5000)
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous)
    else Reflect.deleteProperty(globalThis, "window")
  }
})

test("live range rolls over five minutes without changing history choices", () => {
  assert.equal(LIVE_HOURS * 3600, 300)
  assert.equal(historyMaxPoints(LIVE_HOURS), 300)
  assert.equal(historyRefetchMs(LIVE_HOURS, 60, true), 3000)
  assert.equal(historyRefetchMs(LIVE_HOURS, 15, false), 3000)
  assert.equal(historyRefetchMs(1, 15, false), 15000)
  assert.equal(liveTimeLabel(new Date(2026, 0, 1, 9, 1, 3)), "09:01:03")
  assert.equal(parseHistoryHours(LIVE_HOURS), 1)
})

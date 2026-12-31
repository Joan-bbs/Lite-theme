// The metrics RPC accepts fractional hours. Keep this out of historical defaults.
export const LIVE_HOURS = 5 / 60
export const LIVE_REFRESH_MS = 3000

export function liveTimeLabel(date: Date): string {
  return [date.getHours(), date.getMinutes(), date.getSeconds()].map(n => String(n).padStart(2, "0")).join(":")
}

export const HISTORY_TIME_OPTIONS = [
  { value: 1, label: "1h" },
  { value: 6, label: "6h" },
  { value: 12, label: "12h" },
  { value: 24, label: "24h" },
  { value: 72, label: "3d" },
  { value: 168, label: "7d" },
  { value: 720, label: "30d" },
] as const

export type HistoryHours = (typeof HISTORY_TIME_OPTIONS)[number]["value"]

export function historyRangeI18n(hours: number): { key: "monitor.hoursCount" | "monitor.daysCount"; count: number } {
  if (hours >= 48 && hours % 24 === 0) return { key: "monitor.daysCount", count: hours / 24 }
  return { key: "monitor.hoursCount", count: hours }
}

export function parseHistoryHours(value: unknown, fallback: HistoryHours = 1): HistoryHours {
  const raw = String(value ?? "").trim()
  const match = HISTORY_TIME_OPTIONS.find((option) => option.label === raw || String(option.value) === raw)
  return match?.value ?? fallback
}

export function historyMaxPoints(hours: number): number {
  if (hours === LIVE_HOURS) return 300
  if (hours <= 1) return 90
  if (hours <= 24) return 180
  if (hours <= 168) return 240
  return 300
}

export function probeHistoryMaxPoints(hours: number): number {
  if (hours <= 1) return 720
  return historyMaxPoints(hours)
}

export function historyRefetchMs(hours: number, seconds: number, smart: boolean): number {
  if (hours === LIVE_HOURS) return LIVE_REFRESH_MS
  const minimum = hours <= 1 ? 0 : hours <= 6 ? 10 : hours <= 12 ? 15 :
    hours <= 24 ? 30 : hours <= 72 ? 60 : hours <= 168 ? 120 : 300
  return 1000 * (smart ? Math.max(seconds, minimum) : seconds)
}

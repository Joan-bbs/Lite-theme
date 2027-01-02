// The chart and picker share a string key. Keep ordinary labels unchanged.
export function chartMonitors<T extends { monitor_id: number; monitor_name: string }>(rows: T[]): T[] {
  const ids = new Map<string, Set<number>>()
  for (const row of rows) {
    const set = ids.get(row.monitor_name) ?? new Set<number>()
    set.add(row.monitor_id)
    ids.set(row.monitor_name, set)
  }
  const used = new Set(["created_at", "avg_delay", "packet_loss", ...Object.getOwnPropertyNames(Object.prototype)])
  const keys = new Map<number, string>()
  return rows.map(row => {
    const name = row.monitor_name
    let key = keys.get(row.monitor_id)
    if (!key) {
      key = name
      if (!name || ids.get(name)!.size > 1 || used.has(name) || used.has(name + "_packet_loss")) {
        key = (name || "Task") + " #" + row.monitor_id
        while (ids.has(key) || used.has(key) || used.has(key + "_packet_loss")) key += "·"
      }
      used.add(key)
      used.add(key + "_packet_loss")
      keys.set(row.monitor_id, key)
    }
    return { ...row, monitor_name: key }
  })
}

export function probeLoss(row: { avg_delay: (number | null)[]; lost?: boolean[]; packet_loss?: number[] }, i: number) {
  const measured = row.packet_loss?.[i]
  if (typeof measured === "number" && Number.isFinite(measured)) return Math.min(100, Math.max(0, measured))
  if (row.lost?.[i] !== undefined) return row.lost[i] ? 100 : 0
  const delay = row.avg_delay[i]
  return delay == null ? undefined : delay < 0 ? 100 : 0
}

export function freshReport(online: boolean, lastActive: string, now: number, windowMs: number) {
  const stamp = Date.parse(lastActive)
  return online && stamp >= now - windowMs && stamp <= now ? stamp : null
}

export function probeIsCurrent(last: number | undefined, now: number, interval?: number | null, bucketMs = 0) {
  if (last == null || !Number.isFinite(last)) return false
  const period = interval && interval > 0 ? interval * 1000 : 60_000
  return last <= now && now - last <= bucketMs + Math.max(15_000, 3 * period)
}

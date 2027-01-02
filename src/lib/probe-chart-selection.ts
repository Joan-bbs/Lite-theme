export function nextActiveCharts(input: {
  chartDataKey: string[]
  initialChart?: string
  initializedSignature: string
  appliedInitial?: string
  previous: string[]
}): { charts: string[]; signature: string; appliedInitial?: string; skip: boolean } {
  const signature = input.chartDataKey.join("\u0000")
  if (!signature) {
    return { charts: input.previous, signature: input.initializedSignature, appliedInitial: input.appliedInitial, skip: true }
  }

  if (input.initialChart && input.chartDataKey.includes(input.initialChart) && input.appliedInitial !== input.initialChart) {
    return { charts: [input.initialChart], signature, appliedInitial: input.initialChart, skip: false }
  }

  if (input.initializedSignature === signature) {
    return { charts: input.previous, signature, appliedInitial: input.appliedInitial, skip: true }
  }

  if (!input.initializedSignature) {
    return { charts: [...input.chartDataKey], signature, appliedInitial: input.appliedInitial, skip: false }
  }

  const wasAll = input.initializedSignature.split("\u0000").every(name => input.previous.includes(name))
  const retained = input.chartDataKey.filter(name => input.previous.includes(name))
  return {
    charts: wasAll || !retained.length ? [...input.chartDataKey] : retained,
    signature,
    appliedInitial: input.appliedInitial,
    skip: false,
  }
}

export function monitorNameForId(records: Array<{ monitor_id: number; monitor_name: string }>, initialMonitorId?: number) {
  if (initialMonitorId === undefined) return undefined
  return records.find((monitor) => Number(monitor.monitor_id) === Number(initialMonitorId))?.monitor_name
}

export function taskSelection(names: string[], ids: Map<string, string>, reverse: boolean) {
  const mapping = reverse ? new Map([...ids].map(([name, id]) => [id, name])) : ids
  return names.map(key => mapping.get(key)).filter((key): key is string => key !== undefined)
}

export type SortType = "default" | "online" | "name" | "uptime" | "system" | "cpu" | "mem" | "disk" | "up" | "down"

export const SORT_TYPES: SortType[] = ["default", "online", "name", "uptime", "system", "cpu", "mem", "disk", "up", "down"]

export type SortOrder = "asc" | "desc"

export const SORT_ORDERS: SortOrder[] = ["desc", "asc"]

const modes = new Map<string, SortType>([
  ["跟随后台节点列表", "default"],
  ["在线节点优先", "online"],
  ["按名称排序", "name"],
  ["按 CPU 负载排序", "cpu"],
  ["按上传速度排序", "up"],
  ["按下载速度排序", "down"],
])

export function resolveHomeSort(raw: string): SortType {
  return modes.get(raw) ?? (SORT_TYPES.find(type => type === raw) ?? "default")
}

type OrderedNode = { display_index?: number; uuid?: string; id: number }

// The public node adapter stores the negative of the backend weight.
export function compareNodeOrder(a: OrderedNode, b: OrderedNode): number {
  const delta = (b.display_index ?? 0) - (a.display_index ?? 0)
  if (delta) return delta
  const left = a.uuid ?? ""
  const right = b.uuid ?? ""
  return left === right ? a.id - b.id : left < right ? -1 : 1
}

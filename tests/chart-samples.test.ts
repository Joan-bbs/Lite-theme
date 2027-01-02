import test from "node:test"
import assert from "node:assert/strict"
import { chartMonitors, probeLoss, freshReport } from "../src/lib/chart-samples.ts"

test("same label, different task IDs stay separate even with reserved labels", () => {
  const rows = ["电信", "电信", "电信 #1", "created_at", "__proto__", "UK"].map((monitor_name, i) => ({ monitor_name, monitor_id:i+1 }))
  const labels = chartMonitors(rows).map(r => r.monitor_name)
  assert.equal(new Set(labels).size, 6)
  assert.equal(labels[5], "UK")
  assert.deepEqual(chartMonitors([...rows].reverse()).map(r => r.monitor_name).reverse(), labels)
})
test("jitter is not loss and failed probes do not spill over", () => {
  const avg_delay = [4,4,13,4,4,null,4]
  const lost = avg_delay.map(d => d === null)
  assert.deepEqual(avg_delay.map((_,i)=>probeLoss({avg_delay,lost},i)), [0,0,0,0,0,100,0])
  assert.equal(probeLoss({avg_delay, packet_loss:[12.5]},0),12.5)
  assert.equal(probeLoss({avg_delay},5),undefined)
})
test("history and live views only append actual fresh online reports", () => {
  const now = Date.now(), stamp = new Date(now - 1000).toISOString()
  assert.equal(freshReport(false,stamp,now,300000),null)
  assert.equal(freshReport(true,stamp,now,300000),now-1000)
  assert.equal(freshReport(true,stamp,now+300000,300000),null)
  assert.equal(freshReport(true,"",now,300000),null)
})

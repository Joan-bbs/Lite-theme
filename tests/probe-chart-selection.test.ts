import assert from "node:assert/strict"
import test from "node:test"

import { monitorNameForId, nextActiveCharts } from "../src/lib/probe-chart-selection.ts"

test("applies the URL ping task after the chart keys first initialize as all tasks", () => {
  const keys = ["test2", "test", "测试"]
  const first = nextActiveCharts({
    chartDataKey: keys,
    initializedSignature: "",
    previous: [],
  })
  assert.deepEqual(first.charts, keys)
  assert.equal(first.skip, false)

  const second = nextActiveCharts({
    chartDataKey: keys,
    initialChart: "test2",
    initializedSignature: first.signature,
    appliedInitial: first.appliedInitial,
    previous: first.charts,
  })
  assert.deepEqual(second.charts, ["test2"])
  assert.equal(second.appliedInitial, "test2")
  assert.equal(second.skip, false)

  const afterUserSelectsAll = nextActiveCharts({
    chartDataKey: keys,
    initialChart: "test2",
    initializedSignature: second.signature,
    appliedInitial: second.appliedInitial,
    previous: keys,
  })
  assert.equal(afterUserSelectsAll.skip, true)
  assert.deepEqual(afterUserSelectsAll.charts, keys)
})

test("matches ping task ids even when monitor_id is a numeric string", () => {
  const records = [
    { monitor_id: "2" as unknown as number, monitor_name: "test2" },
    { monitor_id: 3, monitor_name: "test" },
  ]
  assert.equal(monitorNameForId(records, 2), "test2")
  assert.equal(monitorNameForId(records, 3), "test")
  assert.equal(monitorNameForId(records, undefined), undefined)
})

test("reordering and new tasks preserve manual filters", () => {
  const initializedSignature = ["A","B","C"].join("\u0000")
  const chartDataKey = ["B","A","C","D"]
  assert.deepEqual(nextActiveCharts({chartDataKey, initializedSignature, previous:["A"]}).charts, ["A"])
  assert.deepEqual(nextActiveCharts({chartDataKey, initializedSignature, previous:["A","B","C"]}).charts, chartDataKey)
})

import { taskSelection } from "../src/lib/probe-chart-selection.ts"
import { probeIsCurrent } from "../src/lib/chart-samples.ts"
test("duplicate and renamed labels preserve selection by ID", () => {
  const before = new Map([["A","1"],["B","2"]])
  const after = new Map([["A #1","1"],["B","2"],["A #3","3"]])
  const selected = taskSelection(["A"],before,false)
  const state = nextActiveCharts({chartDataKey:[...after.values()], previous:selected, initializedSignature:"1\u00002"})
  assert.deepEqual(taskSelection(state.charts,after,true),["A #1"])
  assert.equal(probeIsCurrent(13000,10000,5),false)
})

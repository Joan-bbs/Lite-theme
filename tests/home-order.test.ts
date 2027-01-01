import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { compareNodeOrder, resolveHomeSort } from "../src/context/sort-context.ts"

test("all managed choices and legacy names map to sort modes", () => {
  const config = JSON.parse(readFileSync(new URL("../Lite-theme.json", import.meta.url), "utf8"))
  const mode = config.configuration.data.find((field: {key?: string}) => field.key === "HomeSortType")
  assert.equal(mode.default, "跟随后台节点列表")
  assert.deepEqual(mode.options.split(",").map(resolveHomeSort), ["default","online","name","cpu","up","down"])
  assert.equal(resolveHomeSort("cpu"), "cpu")
  assert.equal(resolveHomeSort("unknown"), "default")
})

test("node order follows saved positions independently of connectivity, with deterministic ties", () => {
  const nodes = [
    { id: 1, uuid: "b", online: true, display_index: -1 },
    { id: 2, uuid: "c", online: false, display_index: 0 },
    { id: 3, uuid: "a", online: true, display_index: -1 },
  ]
  const order = () => [...nodes].sort(compareNodeOrder).map(n => n.id)
  assert.deepEqual(order(), [2,3,1])
  nodes.forEach(n => { n.online = !n.online })
  assert.deepEqual(order(), [2,3,1])
  nodes[1].display_index = -2
  assert.deepEqual(order(), [3,1,2])
})

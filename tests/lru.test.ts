import assert from "node:assert/strict";
import test from "node:test";
import { SvgCache } from "../src/lru.ts";

test("SVG cache counts UTF-16 keys and paths and refreshes hits", () => {
  const cache = new SvgCache(10);
  cache.set("a", { svg: "🌊" });
  cache.set("b", { svg: "x" });
  assert.equal(cache.get("a")?.svg, "🌊");
  cache.set("c", { svg: "y" });
  assert.equal(cache.get("b"), undefined);
  assert.ok(cache.get("a"));
  cache.set("c", { svg: "123" });
  assert.equal(cache.get("a"), undefined);
  cache.set("d", { svg: "12345" });
  assert.equal(cache.get("d"), undefined);
  assert.equal(cache.get("c")?.svg, "123");
  cache.set("c", { svg: "12345" });
  assert.equal(cache.get("c"), undefined);
});

test("SVG cache also caps tiny entries at 256", () => {
  const cache = new SvgCache(4096);
  for (let i = 0; i <= 256; i++) cache.set(String(i), { svg: "" });
  assert.equal(cache.get("0"), undefined);
  assert.ok(cache.get("1"));
  assert.ok(cache.get("256"));
});

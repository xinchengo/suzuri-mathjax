// Run separately with --expose-gc so ordinary tests don't depend on V8 GC timing.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { render } from "../src/renderer.ts";

const gc = global.gc;
assert(gc, "Run node --expose-gc tests/memory.ts");
const formulas: Parameters<typeof render>[0][] = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], "utf8"))
  : Array.from({ length: 600 }, (_, i) => ({ source: `x_{${i}}+1` }));
assert(formulas.length > 256, "Use a corpus larger than the result cache");
const heaps: number[] = [];
let baseline: string | undefined;
for (let pass = 1; pass <= 4; pass++) {
  const hash = createHash("sha256");
  for (const formula of formulas)
    hash.update(JSON.stringify(await render(formula)));
  const digest = hash.digest("hex");
  baseline ??= digest;
  assert.equal(digest, baseline);
  await new Promise<void>((resolve) => setImmediate(resolve));
  gc();
  const heap = process.memoryUsage().heapUsed / 1024 ** 2;
  heaps.push(heap);
  console.log(
    `Pass ${pass}, ${formulas.length} formulas, ${heap.toFixed(1)} MiB heap, ${digest}`,
  );
}
// Allow for lazy initialization and GC jitter after warm-up.
assert(heaps[3] - heaps[1] < 16, "Heap grew by at least 16 MiB after warm-up");

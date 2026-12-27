import { createInterface } from "node:readline";
import { render } from "./renderer.ts";
for await (const line of createInterface({ input: process.stdin })) {
  let id = null;
  try {
    const msg = JSON.parse(line);
    id = msg.id;
    if (msg.method !== "render") throw Error("Expected render");
    const result = await render(msg.params);
    console.log(JSON.stringify({ jsonrpc: "2.0", id, result }));
  } catch (e) {
    console.log(
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: String(e).slice(0, 250) },
      }),
    );
  }
}

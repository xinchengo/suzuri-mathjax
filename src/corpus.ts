import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { unified } from "unified";
import parse from "remark-parse";
import math from "remark-math";
import frontmatter from "remark-frontmatter";
import { Resvg } from "@resvg/resvg-js";
import { render } from "./renderer.ts";
const parser = unified()
  .use(parse)
  .use(frontmatter, ["yaml", "toml"])
  .use(math);
const root = process.argv[2] || "../blog-zh/src/content/blog";
mkdirSync("out", { recursive: true });
const times: number[] = [];
const rows: string[] = [];
const failures: string[] = [];
const formulas: {
  source: string;
  display: boolean;
  macros: string;
  file: string;
  line: number;
}[] = [];
const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
for (const file of readdirSync(root, {
  recursive: true,
  encoding: "utf8",
}).filter((f) => /\.mdx?$/.test(f))) {
  let macros = "";
  let total = 0,
    failed = 0;
  async function walk(n: any) {
    if (n.type === "math" || n.type === "inlineMath") {
      const source = n.value,
        display = n.type === "math",
        line = n.position.start.line;
      total++;
      const params = { source, display, macros };
      formulas.push({ file, line, ...params });
      const t = performance.now();
      let output = "";
      try {
        const r = await render(params);
        times.push(performance.now() - t);
        if (r.svg.includes("<text")) throw Error("unresolved text");
        const raster = new Resvg(r.svg, {
          font: { loadSystemFonts: false },
          fitTo: {
            mode: "width",
            value: Math.max(1, Math.min(1200, Math.ceil(r.width_em * 22))),
          },
        }).render();
        if (
          !raster.pixels.some((x, i) => i % 4 === 3 && x > 0) &&
          !/\\(?:new|renew|provide)command/.test(source)
        )
          throw Error("Blank SVG");
        output =
          '<img src="data:image/svg+xml;base64,' +
          Buffer.from(r.svg).toString("base64") +
          '">';
      } catch (e) {
        failed++;
        failures.push(file + ":" + line + " " + String(e));
        output = "<b>" + escape(String(e)) + "</b>";
      }
      rows.push(
        "<section><small>" +
          escape(file) +
          ":" +
          line +
          "</small><pre>" +
          escape(source) +
          "</pre>" +
          output +
          "</section>",
      );
      if (
        /\\(?:(?:new|renew|provide)command|label\{)/.test(source) &&
        macros.length < 32768
      )
        macros += source + "\n";
    }
    for (const child of n.children || []) await walk(child);
  }
  await walk(parser.parse(readFileSync(root + "/" + file, "utf8")));
  if (total) console.log(file, total, failed);
}
times.sort((a, b) => a - b);
const summary = {
  total: formulas.length,
  failed: failures.length,
  p50: times[Math.floor(times.length * 0.5)],
  p95: times[Math.floor(times.length * 0.95)],
};
console.log(summary);
writeFileSync("out/formulas.json", JSON.stringify(formulas));
writeFileSync("out/errors.txt", failures.join("\n"));
writeFileSync(
  "out/index.html",
  "<!doctype html><meta charset=utf-8><title>Fira Math · Suzuri</title><style>body{font:16px system-ui;margin:auto;max-width:960px;padding:3em}section{padding:1em 0;border-top:1px solid #ccc}pre{white-space:pre-wrap}small{color:#527887}img{max-width:100%;zoom:.6}b{color:#b33}</style><h1>Fira Math · " +
    (summary.total - summary.failed) +
    " / " +
    summary.total +
    "</h1>" +
    rows.join(""),
);

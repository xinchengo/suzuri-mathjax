import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { render } from "../src/renderer.ts";
import { Resvg } from "@resvg/resvg-js";
const tex = String.raw;
const macros = tex`\newcommand{\KL}[2]{\operatorname{KL}({#1}\parallel{#2})}`;

test("scoped TeX colors leave surrounding symbols in the foreground", async () => {
  const { svg } = await render({
    source: tex`{\color{red}x}+{\color[RGB]{0,0,255}y}`,
  });
  assert.match(svg, /fill="currentColor"/);
  const pixels = new Resvg(svg).render().pixels;
  const colors = new Set<string>();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 255) colors.add(pixels.subarray(i, i + 3).toString("hex"));
  }
  assert.deepEqual(colors, new Set(["ff0000", "000000", "0000ff"]));
});

test("blank lines inside display math preserve the aligned equation", async () => {
  const source = tex`\begin{aligned}
a &= b \\

c &= d
\end{aligned}`;
  const withBlank = await render({ source, display: true });
  const compact = await render({
    source: source.replace("\n\n", "\n"),
    display: true,
  });
  assert.equal(withBlank.svg, compact.svg);
});

test("cache isolation and macro edits", async () => {
  const source = tex`\KL P Q`;
  const first = await render({ source, macros });
  assert.equal(
    first.svg,
    (await render({ source: tex`\KL{P}{Q}`, macros })).svg,
  );
  await assert.rejects(render({ source }), /Undefined/);
  assert.notEqual(
    first.svg,
    (
      await render({
        source,
        macros: macros.replace("operatorname{KL}", "operatorname{D}"),
      })
    ).svg,
  );
  assert.equal(first, await render({ source, macros }));
});
test("provide, renew, optional arguments and nested braces", async () => {
  const macros = tex`\providecommand{\foo}[1][x]{\frac{1}{#1}}
  \providecommand{\foo}{B}
  \renewcommand{\barfoo}{Y}`;
  assert.equal(
    (await render({ macros, source: tex`\foo\barfoo` })).svg,
    (await render({ source: tex`\frac{1}{x}Y` })).svg,
  );
});
test("numbered references and unknown labels", async () => {
  const source = tex`\eqref{eq}`;
  assert.equal(
    (await render({ source, macros: tex`x=y\label{eq}\tag{3.2}` })).svg,
    (await render({ source: tex`\text{(3.2)}` })).svg,
  );
  await assert.rejects(render({ source }), /Unknown equation/);
});
test("self-contained glyphs and baseline", async () => {
  const r = await render({ source: tex`\frac{x}{y}`, display: true });
  assert.ok(r.depth_em > 0 && r.height_em > 0 && r.width_em > 0);
  assert.doesNotMatch(r.svg, /<use|<text|href=|data-latex/);
  assert.match(r.svg, /<path/);
  assert.ok(
    new Resvg(r.svg, { font: { loadSystemFonts: false } })
      .render()
      .pixels.some((n) => n > 0),
  );
});
test("stdio recovers after errors", () => {
  const input = ["bad", "\\badmacro", "x"]
    .map((source, id) =>
      id
        ? JSON.stringify({ id, method: "render", params: { source } })
        : source,
    )
    .join("\n");
  const r = spawnSync("./bin/suzuri-mathjax", [], { input, encoding: "utf8" });
  assert.equal(r.status, 0);
  const [bad, err, ok] = r.stdout
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  assert.ok(bad.error && err.error && ok.result.svg && ok.id === 2);
});
test("font fallback outlines for the blog", async () => {
  const r = await render({ source: "x\\triangleq y+\\text{横向电流流入}" });
  assert.doesNotMatch(r.svg, /<text[ >]/);
  assert.match(r.svg, /<path/);
});
test("inline relations retain both sides including the closing delimiter", async () => {
  const macros = tex`\newcommand{\KL}[2]{\operatorname{D}({#1}\parallel{#2})}`;
  for (const source of ["\\KL P Q", "\\KL{P}{Q}"]) {
    const { svg } = await render({ source, macros });
    const glyphs = [...svg.matchAll(/data-c="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(
      glyphs.filter((c) => c !== "2061"),
      ["44", "28", "1D443", "2225", "1D444", "29"],
    );
  }
  const { svg } = await render({ source: "a+b=c" });
  assert.match(svg, /data-c="1D450"/);
});

test(
  "editor text uses measured advances, isolated from math and other fonts",
  { skip: process.platform !== "darwin" },
  async () => {
    const family = "Helvetica";
    const source = tex`\text{A 中文 \& B}`;
    const before = await render({ source });
    const custom = await render({ source, family });
    assert.notEqual(custom.svg, before.svg);
    assert.doesNotMatch(custom.svg, /<text|href=/);
    assert.equal(
      (await render({ source: "x+y", family })).svg,
      (await render({ source: "x+y" })).svg,
    );
    assert.equal(await render({ source }), before);
    assert.ok(
      (await render({ source: tex`\text{WWWW}`, family })).width_em >
        3 * (await render({ source: tex`\text{iiii}`, family })).width_em,
    );
  },
);

test("fresh macro and color state after successful and failed requests", async () => {
  const definitions = tex`\gdef\isolated{x}\definecolor{red}{RGB}{0,255,0}`;
  const custom = await render({
    source: definitions + tex`\color{red}\isolated`,
  });
  assert.match(custom.svg, /fill="#00ff00"/);
  await assert.rejects(render({ source: tex`\isolated` }), /Undefined/);
  assert.match((await render({ source: tex`\color{red}a` })).svg, /fill="red"/);
  await assert.rejects(
    render({ source: definitions + tex`\unknowncommand` }),
    /Undefined/,
  );
  await assert.rejects(render({ source: tex`\isolated+1` }), /Undefined/);
  assert.match((await render({ source: tex`\color{red}b` })).svg, /fill="red"/);
});

test("mathtools tag definitions are local to a request", async () => {
  await render({ source: tex`\newtagform{local}{(}{)}x` });
  await render({ source: tex`\newtagform{local}{[}{]}y` });
});

test(
  "font measurement is isolated on cache misses and after errors",
  { skip: process.platform !== "darwin" },
  async () => {
    const source = tex`\text{iiiiiiii}`;
    const ordinary = await render({ source });
    const narrow = await render({ source, family: "Helvetica" });
    const wide = await render({ source, family: "Courier" });
    assert.ok(wide.width_em > narrow.width_em * 2);
    await assert.rejects(
      render({ source: tex`\unknowncommand`, family: "Helvetica" }),
    );
    assert.deepEqual(await render({ source: source + " " }), ordinary);
  },
);

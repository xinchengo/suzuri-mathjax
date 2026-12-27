import { outline } from "./outlines.ts";
import { prepare } from "./context.ts";
import { init } from "@mathjax/src/bundle/node-main.mjs";

const mj = await init({
  loader: { load: ["input/tex", "output/svg", "[tex]/mathtools"] },
  tex: {
    packages: {
      "[+]": ["mathtools"],
      "[-]": ["noerrors", "noundefined", "require"],
    },
    maxBuffer: 65536,
    maxMacros: 3000,
    formatError: (_: unknown, error: Error) => {
      throw Error(error.message);
    },
  },
  output: { font: "mathjax-fira" },
  // Suzuri places a single SVG per formula. MathJax otherwise splits at relations.
  svg: { fontCache: "none", linebreaks: { inline: false } },
});
type Formula = { source: string; display?: boolean; macros?: string };
type Result = {
  svg: string;
  width_em: number;
  height_em: number;
  depth_em: number;
};
const cache = new Map<string, Result>();

// The stdio loop serializes calls. Rebuild the TeX context so edits, deleted
// definitions and concurrently open documents cannot leak into each other.
export async function render({
  source,
  display = false,
  macros = "",
}: Formula): Promise<Result> {
  if (
    typeof source !== "string" ||
    typeof macros !== "string" ||
    source.length + macros.length > 65536
  )
    throw Error("Invalid or oversized formula");
  const key = JSON.stringify([source, display, macros]);
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  mj.startup.getComponents();
  const a = mj.startup.adaptor;
  const node = await mj.tex2svgPromise(prepare(source, macros), { display });
  if (a.childNodes(node).length !== 1)
    throw Error("Expected a single math SVG");
  const svg = a.firstChild(node);
  const [, y, w, h] = a.getAttribute(svg, "viewBox").split(/\s+/).map(Number);
  if (!Number.isFinite(y + w + h) || w < 0 || h < 0)
    throw Error("Invalid math bounds");
  const width = Math.max(1, w),
    height = Math.max(1, h);
  a.setAttribute(svg, "width", String(width / 25));
  a.setAttribute(svg, "height", String(height / 25));
  let xml = outline(a.outerHTML(svg)).replace(/ data-latex="[^"]*"/g, "");
  if (/<(?:image|script|foreignObject|a)\b|\shref=|url\s*\(/i.test(xml))
    throw Error("External SVG resource");
  const result = {
    svg: xml,
    width_em: width / 1000,
    height_em: Math.max(0, -y / 1000),
    depth_em: Math.max(0, (height + y) / 1000),
  };
  cache.set(key, result);
  if (cache.size > 256) cache.delete(cache.keys().next().value!);
  return result;
}

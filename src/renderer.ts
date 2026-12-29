import { SvgCache } from "./lru.ts";
import { outline, editorFont, layout } from "./outlines.ts";
import { prepare } from "./context.ts";
import { init } from "@mathjax/src/bundle/node-main.mjs";

const mj = await init({
  loader: {
    load: [
      "input/tex",
      "output/svg",
      "[tex]/mathtools",
      "[tex]/color",
      "[tex]/begingroup",
    ],
  },
  tex: {
    packages: {
      "[+]": ["mathtools", "color", "begingroup"],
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
type Formula = {
  family?: string;
  source: string;
  display?: boolean;
  macros?: string;
};
type Result = {
  svg: string;
  width_em: number;
  height_em: number;
  depth_em: number;
};
const cache = new SvgCache<Result>(16 * 1024 * 1024);
const { adaptor: a, output, input } = mj.startup;
const parser = input[0].parseOptions;
const mathtools = { ...parser.options.mathtools };
const defaultFont = output.options.mtextFont;
const measure = output.measureTextNode.bind(output);
let activeFont: string | undefined;
output.measureTextNode = (node) => {
  if (!activeFont || a.getAttribute(node, "data-variant") !== "-explicitFont")
    return measure(node);
  return layout(
    a.textContent(node),
    parseFloat(a.getAttribute(node, "font-size")) || 1000,
    activeFont,
  );
};

// The stdio loop and corpus runner serialize requests. Recreating the input
// jax would register a permanent mathtools tag class on every cache miss.
async function typeset(tex: string, display: boolean, font?: string) {
  // Run the boundary separately so malformed TeX cannot skip it.
  await mj.tex2svgPromise("\\begingroupSandbox", { display: false });
  const colors = parser.packageData.get("color");
  activeFont = font;
  try {
    if (font) output.options.mtextFont = "SuzuriText";
    return await mj.tex2svgPromise(tex, { display });
  } finally {
    activeFont = undefined;
    output.options.mtextFont = defaultFont;
    // MathJax 4.1 caches measurements under the shared SuzuriText alias.
    output.unknownCache.clear();
    // These extension states live outside the sandbox's macro maps.
    parser.tags.reset();
    parser.tags.mtFormats.clear();
    parser.tags.mtCurrent = null;
    Object.assign(parser.options.mathtools, mathtools);
    colors.model = new colors.model.constructor();
  }
}

export async function render({
  source,
  display = false,
  macros = "",
  family = "",
}: Formula): Promise<Result> {
  if (
    typeof source !== "string" ||
    typeof macros !== "string" ||
    source.length + macros.length > 65536
  )
    throw Error("Invalid or oversized formula");
  const key = JSON.stringify([source, display, macros, family]);
  const hit = cache.get(key);
  if (hit) return hit;
  const font = editorFont(family);
  const node = await typeset(prepare(source, macros), display, font);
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
  let xml = outline(a.outerHTML(svg), font).replace(/ data-latex="[^"]*"/g, "");
  if (/<(?:image|script|foreignObject|a)\b|\shref=|url\s*\(/i.test(xml))
    throw Error("External SVG resource");
  const result = {
    svg: xml,
    width_em: width / 1000,
    height_em: Math.max(0, -y / 1000),
    depth_em: Math.max(0, (height + y) / 1000),
  };
  cache.set(key, result);
  return result;
}

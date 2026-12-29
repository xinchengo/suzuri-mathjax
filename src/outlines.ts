import { SvgCache } from "./lru.ts";
import { openSync, type Font } from "fontkit";
let fonts: Font[] | undefined;
function fallbackFonts() {
  if (!fonts) {
    const stix = openSync("/System/Library/Fonts/Supplemental/STIXGeneral.otf");
    const heiti = openSync("/System/Library/Fonts/STHeiti Light.ttc");
    if ("fonts" in stix || !("fonts" in heiti))
      throw Error("Missing macOS fallback fonts");
    fonts = [
      stix,
      heiti.fonts.find((f) => f.postscriptName === "STHeitiSC-Light") ||
        heiti.fonts[0],
    ];
  }
  return fonts;
}
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const bundled = fileURLToPath(new URL("../font", import.meta.url));
const helper = existsSync(bundled)
  ? bundled
  : fileURLToPath(new URL("../out/font", import.meta.url));
type Run = { width: number; top: number; bottom: number; svg: string };
const runs = new SvgCache<Run>(4 * 1024 * 1024);
function nativeRun(family: string, text: string) {
  const key = JSON.stringify([family, text]);
  const hit = runs.get(key);
  if (hit) return hit;
  try {
    const run: Run = JSON.parse(
      execFileSync(helper, [family], {
        input: text,
        encoding: "utf8",
        timeout: 1000,
        maxBuffer: 4 * 1024 * 1024,
      }),
    );
    runs.set(key, run);
    return run;
  } catch {
    return undefined;
  }
}
export function editorFont(family: string) {
  if (
    typeof family === "string" &&
    family &&
    family.length <= 256 &&
    nativeRun(family, "")
  )
    return family;
}

// Use the same advances for MathJax's bounding box and GPUI's path-only SVG.
export function layout(
  text: string,
  size: number,
  editor?: string,
  draw = false,
) {
  const run = editor && nativeRun(editor, text);
  if (run) {
    const scale = size / 1000;
    return {
      w: (run.width * scale) / 1000,
      h: Math.max(0.75, (run.top * scale) / 1000),
      d: Math.max(0.2, (-run.bottom * scale) / 1000),
      paths:
        draw && run.svg
          ? '<path transform="scale(' + scale + ')" d="' + run.svg + '"/>'
          : "",
    };
  }
  let x = 0,
    paths = "",
    h = 0.75,
    d = 0.2;
  for (const c of text) {
    const code = c.codePointAt(0)!;
    const font = fallbackFonts().find((f) => f.hasGlyphForCodePoint(code));
    if (!font) throw Error("Missing glyph U+" + code.toString(16));
    const glyph = font.glyphForCodePoint(code);
    const scale = size / font.unitsPerEm;
    h = Math.max(h, (glyph.bbox.maxY * scale) / 1000);
    d = Math.max(d, (-glyph.bbox.minY * scale) / 1000);
    if (draw && glyph.path.commands.length)
      paths +=
        '<path transform="translate(' +
        x +
        ",0) scale(" +
        scale +
        ')" d="' +
        glyph.path.toSVG() +
        '"/>';
    x += glyph.advanceWidth * scale;
  }
  return { paths, w: x / 1000, h, d };
}
export function outline(svg: string, editor?: string) {
  const entities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
  };
  return svg.replace(
    /<text ([^>]*)>([^<]*)<\/text>/g,
    (_, attrs: string, raw: string) => {
      const text = raw.replace(
        /&(amp|lt|gt|quot|apos);/g,
        (_, k: string) => entities[k],
      );
      const size = Number(attrs.match(/font-size="([\d.]+)px"/)?.[1] || 1000);
      return layout(
        text,
        size,
        attrs.includes('data-variant="-explicitFont"') ? editor : undefined,
        true,
      ).paths;
    },
  );
}

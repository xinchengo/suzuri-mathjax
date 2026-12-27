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
// MathJax emits SVG text for glyphs outside the selected math font.
// GPUI's SVG mask renderer cannot rely on a browser's font fallback.
export function outline(svg: string) {
  return svg.replace(
    /<text ([^>]*)>([^<]*)<\/text>/g,
    (_, attrs: string, text: string) => {
      const size = Number(attrs.match(/font-size="([\d.]+)px"/)?.[1] || 1000);
      let x = 0,
        paths = "";
      for (const c of text) {
        const code = c.codePointAt(0)!;
        const font = fallbackFonts().find((f) => f.hasGlyphForCodePoint(code));
        if (!font) throw Error("Missing glyph U+" + code.toString(16));
        const glyph = font.glyphForCodePoint(code);
        const scale = size / font.unitsPerEm;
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
      return paths;
    },
  );
}

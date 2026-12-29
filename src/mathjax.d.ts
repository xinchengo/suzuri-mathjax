declare module "@mathjax/src/bundle/node-main.mjs" {
  interface ColorModel {
    constructor: new () => ColorModel;
  }
  export function init(options: object): Promise<{
    startup: {
      input: {
        parseOptions: {
          tags: {
            reset(): void;
            mtFormats: Map<string, unknown>;
            mtCurrent: unknown;
          };
          options: { mathtools: Record<string, unknown> };
          packageData: {
            get(name: "color"): { model: ColorModel };
          };
        };
      }[];
      output: {
        unknownCache: Map<string, unknown>;
        options: { mtextFont: string };
        measureTextNode(node: unknown): { w: number; h: number; d: number };
      };
      adaptor: {
        textContent(node: unknown): string;
        childNodes(node: unknown): unknown[];
        firstChild(node: unknown): unknown;
        getAttribute(node: unknown, key: string): string;
        setAttribute(node: unknown, key: string, value: string): void;
        outerHTML(node: unknown): string;
      };
    };
    tex2svgPromise(
      source: string,
      options: { display: boolean },
    ): Promise<unknown>;
  }>;
}

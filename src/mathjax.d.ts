declare module "@mathjax/src/bundle/node-main.mjs" {
  export function init(options: object): Promise<{
    startup: {
      getComponents(): void;
      adaptor: {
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

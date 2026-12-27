// Capture balanced command bodies, including nested braces and escaped delimiters.
function definitions(text: string) {
  const items: string[] = [];
  const pattern =
    /\\(?:new|renew|provide)command\s*\{\\[a-zA-Z@]+\}\s*(?:\[\d\]\s*)?(?:\[[^\]]*\]\s*)?\{/g;
  let match;
  while ((match = pattern.exec(text))) {
    let depth = 1,
      i = pattern.lastIndex;
    for (; depth && i < text.length; i++) {
      if (text[i] === "\\") i++;
      else if (text[i] === "{") depth++;
      else if (text[i] === "}") depth--;
    }
    if (!depth) {
      items.push(text.slice(match.index, i));
      pattern.lastIndex = i;
    }
  }
  return items;
}
export function prepare(source: string, context: string) {
  const labels = new Map<string, string>();
  for (const line of context.split("\n")) {
    const tag = line.match(/\\tag\{([^{}]+)\}/)?.[1];
    const label = line.match(/\\label\{([^{}]+)\}/)?.[1];
    if (tag && label) labels.set(label, tag);
  }
  const seen = new Set<string>();
  const preamble = definitions(context).join("\n");
  const text =
    preamble +
    "\n" +
    source
      .replace(/\\label\{[^{}]+\}/g, "")
      .replace(/\\tag\{([^{}]+)\}/g, "\\qquad\\text{($1)}")
      .replace(/\\(eqref|ref)\{([^{}]+)\}/g, (_, kind, key) => {
        const tag = labels.get(key);
        if (!tag) throw Error("Unknown equation label: " + key);
        return kind === "eqref"
          ? "\\text{(" + tag + ")}"
          : "\\text{" + tag + "}";
      });
  let result = "",
    cursor = 0;
  for (const def of definitions(text)) {
    const name = def.match(/\{(\\[a-zA-Z@]+)\}/)![1];
    const at = text.indexOf(def, cursor);
    result += text.slice(cursor, at);
    if (!def.startsWith("\\providecommand") || !seen.has(name))
      result += def.replace(/^\\providecommand/, "\\newcommand");
    seen.add(name);
    cursor = at + def.length;
  }
  return result + text.slice(cursor);
}

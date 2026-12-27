import fs from "node:fs";
const ratex = JSON.parse(fs.readFileSync("out/ratex.json", "utf8"));
let i = 0,
  errors = 0;
const html = fs
  .readFileSync("out/index.html", "utf8")
  .replace(/<\/pre>/g, () => {
    const entry = ratex[i++];
    if (!entry.svg) errors++;
    return (
      "</pre><div>RaTeX</div>" +
      (entry.svg
        ? '<img src="data:image/svg+xml;base64,' +
          Buffer.from(entry.svg).toString("base64") +
          '">'
        : "<b>Render failed</b>") +
      "<div>MathJax · Fira</div>"
    );
  });
if (i !== ratex.length) throw Error("Regenerate both inputs together");
console.log({ formulas: i, ratexErrors: errors });
fs.writeFileSync("out/comparison.html", html);

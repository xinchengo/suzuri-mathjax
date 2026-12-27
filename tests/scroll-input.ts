import fs from "node:fs";
const rows = fs
  .readFileSync("out/index.html", "utf8")
  .split("<section>")
  .filter((s) => s.startsWith("<small>expert-algorithms-gradient-descent/"));
const docs = rows.map((s) =>
  Buffer.from(s.match(/base64,([^"]+)/)![1], "base64").toString(),
);
if (docs.length <= 12)
  throw Error("Run npm run corpus before measuring scroll costs");
fs.writeFileSync("out/scroll.json", JSON.stringify(docs));

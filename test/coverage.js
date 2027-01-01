// How much of the grammar do the cases in test/corpus exercise?
//
// A grammar has no lines to cover, so this counts what a parser of LikeC4 can produce, as listed in
// src/node-types.json:
//   - every named node, for example `relation`
//   - every kind of child that a node can have, for example `tags` inside `relation`
//   - every keyword and punctuation token, for example "navigateTo"
// An item is covered when it occurs in the syntax tree of at least one corpus case. `npm test`
// checks that those trees are right; this script checks that nothing is left without a case. It does
// not look inside a token: the quotes of a string or the forms of a comment count as one item.
//
// Usage: node test/coverage.js [--min PERCENT]    prints what is missing, exits 1 below PERCENT
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.join(__dirname, "..");
const flag = process.argv.indexOf("--min");
const min = flag > 0 ? Number(process.argv[flag + 1]) : 0;
if (Number.isNaN(min)) throw new Error("--min needs a number");

// Each item is a tree-sitter query, so the parser itself answers whether it occurs.
const items = [];
for (const node of JSON.parse(fs.readFileSync(path.join(root, "src/node-types.json"), "utf8"))) {
  const pattern = (type) => (type.named ? `(${type.type})` : JSON.stringify(type.type));
  items.push(pattern(node));
  for (const [field, { types }] of Object.entries(node.fields ?? {}))
    for (const type of types) items.push(`(${node.type} ${field}: ${pattern(type)})`);
  for (const type of node.children?.types ?? []) items.push(`(${node.type} ${pattern(type)})`);
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "likec4-corpus-"));
let output;
try {
  const files = [];
  const corpus = path.join(root, "test/corpus");
  for (const file of fs.readdirSync(corpus)) {
    // "=== / title / ===", source, "---", expected tree
    const cases = fs.readFileSync(path.join(corpus, file), "utf8")
      .matchAll(/^={3,}\r?\n[^\n]+\n={3,}\r?\n([\s\S]*?)^-{3,}\r?$/gm);
    for (const [, source] of cases) {
      files.push(path.join(temp, `${files.length}.c4`));
      fs.writeFileSync(files.at(-1), source);
    }
  }
  fs.writeFileSync(path.join(temp, "items.scm"), items.map((item, i) => `${item} @item${i}`).join("\n"));
  fs.writeFileSync(path.join(temp, "files.txt"), files.join("\n"));
  output = execFileSync(
    "npx",
    ["tree-sitter", "query", "--captures", path.join(temp, "items.scm"), "--paths", path.join(temp, "files.txt")],
    { cwd: root, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] },
  );
  console.log(`${files.length} corpus cases`);
} finally {
  fs.rmSync(temp, { recursive: true });
}

const seen = new Set([...output.matchAll(/\bitem(\d+)\b/g)].map(([, i]) => Number(i)));
const missing = items.filter((_, i) => !seen.has(i));
for (const item of missing) console.log(`  not covered: ${item}`);
const percent = (100 * seen.size) / items.length;
console.log(`${seen.size} of ${items.length} grammar items covered: ${percent.toFixed(1)}%`);
if (percent < min) {
  console.error(`below the threshold of ${min}%`);
  process.exitCode = 1;
}

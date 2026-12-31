// Parse every .c4 file of the LikeC4 repository, as an editor would.
//
// The files that the grammar cannot parse yet are listed in test/upstream-gaps.txt. The check fails
// when a file outside the list has an error, and also when a listed file parses: then the line has
// to go, so the list only gets shorter.
//
// Usage: node test/upstream.js [--update]    --update rewrites the list
// The files are downloaded once into .upstream/ (git, network).
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const REPO = "https://github.com/likec4/likec4";
const TAG = "v1.62.0";
const COMMIT = "aba06c012a36fd1592abb112960d627caef68860"; // what TAG pointed to

const root = path.join(__dirname, "..");
const dir = path.join(root, ".upstream");
const list = path.join(root, "test/upstream-gaps.txt");
const git = (...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" });

if (!fs.existsSync(path.join(dir, COMMIT))) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir);
  git("init", "--quiet");
  git("sparse-checkout", "set", "--no-cone", "*.c4");
  git("fetch", "--quiet", "--depth=1", "--filter=blob:none", REPO, `refs/tags/${TAG}`);
  git("-c", "advice.detachedHead=false", "checkout", "--quiet", "FETCH_HEAD");
  if (git("rev-parse", "HEAD").trim() !== COMMIT) throw new Error(`${TAG} is not ${COMMIT} any more`);
  fs.writeFileSync(path.join(dir, COMMIT), "");
}

const files = git("ls-files", "*.c4").trim().split("\n").sort();
fs.writeFileSync(path.join(dir, "files.txt"), files.map((file) => path.join(dir, file)).join("\n"));
// Prints one line per file with an error and exits 1 if there is any.
const parse = spawnSync("npx", ["tree-sitter", "parse", "--quiet", "--paths", path.join(dir, "files.txt")], {
  cwd: root,
  encoding: "utf8",
});
if (parse.error || (parse.status !== 0 && !/\((ERROR|MISSING)/.test(parse.stdout))) {
  throw parse.error ?? new Error(parse.stderr);
}
const failing = new Map();
for (const line of parse.stdout.split("\n")) {
  const error = line.match(/^(.*?)\s*\tParse:.*\((ERROR|MISSING)[^[]*\[(\d+), (\d+)\]/);
  if (error) failing.set(path.relative(dir, error[1]), `line ${Number(error[3]) + 1}`);
}

console.log(`${files.length - failing.size} of ${files.length} files from LikeC4 ${TAG} parse without errors`);
if (process.argv.includes("--update")) {
  const header = `# Files of LikeC4 ${TAG} that the grammar cannot parse yet, see issue #2.\n# Written by: node test/upstream.js --update\n`;
  fs.writeFileSync(list, header + files.filter((file) => failing.has(file)).map((file) => `${file}\n`).join(""));
} else {
  const known = new Set(fs.readFileSync(list, "utf8").split("\n").filter((line) => line && !line.startsWith("#")));
  const broken = [...failing].filter(([file]) => !known.has(file));
  const fixed = [...known].filter((file) => !failing.has(file));
  for (const [file, line] of broken) console.error(`  new error: ${file}, ${line}`);
  for (const file of fixed) console.error(`  parses now, remove it from test/upstream-gaps.txt: ${file}`);
  if (broken.length || fixed.length) process.exitCode = 1;
}

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
const files = walk(root).filter(file => /\.(?:js|mjs)$/.test(file) && !file.includes(`${path.sep}node_modules${path.sep}`));
for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) failures.push(`Syntax error in ${path.relative(root, file)}\n${result.stderr || result.stdout}`);
}

const htmlPath = path.join(root, "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const seen = new Set();
for (const id of ids) {
  if (seen.has(id)) failures.push(`Duplicate HTML id: ${id}`);
  seen.add(id);
}
const jsText = files.filter(file => file.includes(`${path.sep}js${path.sep}`)).map(file => fs.readFileSync(file, "utf8")).join("\n");
const refs = new Set([
  ...[...jsText.matchAll(/\$\("([^"]+)"\)/g)].map(match => match[1]),
  ...[...jsText.matchAll(/getElementById\("([^"]+)"\)/g)].map(match => match[1])
]);
for (const id of refs) if (!seen.has(id)) failures.push(`Missing DOM id referenced by JavaScript: ${id}`);
for (const match of html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css))"/g)) {
  const asset = path.resolve(root, match[1]);
  if (!fs.existsSync(asset)) failures.push(`Missing local asset: ${match[1]}`);
}
if (failures.length) {
  console.error(failures.join("\n\n"));
  process.exitCode = 1;
} else {
  console.log(`Validation passed: ${files.length} JavaScript files, ${ids.length} unique HTML IDs, ${refs.size} referenced DOM IDs, and local assets.`);
}

// What the repo's own checks share: files, throwaway folders and running scripts.
const { execFileSync, spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const TEMP = "/tmp/ai-temp-data";

const made = [];
process.on("exit", () => { for (const dir of made) fs.rmSync(dir, { recursive: true, force: true }); });

function tempDir(name) {
  fs.mkdirSync(TEMP, { recursive: true });
  const dir = fs.mkdtempSync(path.join(TEMP, `${name}-`));
  made.push(dir);
  return dir;
}

const files = (dir) => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
  .map((e) => path.relative(dir, path.join(e.parentPath, e.name))).sort();

// Each file's path and content, so a changed, new or missing one shows by name.
const hashTree = (dir, keep = () => true) => Object.fromEntries(files(dir).filter(keep)
  .map((f) => [f, createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex")]));

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

const script = (name, args = [], env = {}, root = ROOT) => {
  const r = spawnSync("sh", [path.join(root, "scripts", name), ...args], { encoding: "utf8", env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

const findNode = (n, id) => n?.id === id ? n : (n?.children ?? []).map((c) => findNode(c, id)).find(Boolean);

module.exports = { ROOT, tempDir, files, hashTree, git, script, findNode };

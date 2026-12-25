// The repo is in English. What's left in Chinese is data: project names the checks try, and the section names english.pl looks for.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, git } = require("./kit.cjs");

const DATA = ["mods/rushi-inbox/check-inbox.cjs", "scripts/english.pl", "shared/check-project.cjs", "tests/check-import.cjs"];
const chinese = git(ROOT, "ls-files", "-co", "--exclude-standard").split("\n")
  .filter((f) => /\.(md|js|cjs|json|sh|pl|ts|svg)$/.test(f) && fs.existsSync(path.join(ROOT, f)) && /[\p{Script=Han}\u300c\u300d]/u.test(fs.readFileSync(path.join(ROOT, f), "utf8")));
assert.deepEqual(chinese, DATA);
console.log("ok: in English.");

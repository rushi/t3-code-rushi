// scripts/import-t3.sh: which of T3's files come along, and what it renames in them.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { files, git, hashTree, put: putIn, script, tempDir } = require("./kit.cjs");

// A T3 small enough to read: two mods we take, one we don't, and shared modules reached and not.
const up = tempDir("t3");
const put = (name, text) => putIn(up, name, text);
const layout = `{ "id": "root", "preview": "layouts/herdr-t3.svg",
  "children": [{ "id": "agents", "content": { "mod": "t3-agents" } }, { "id": "inbox", "content": { "mod": "t3-inbox", "props": { "menu": "t3-menu" } } }] }\n`;
const store = `export const KEY = { inboxRows: "t3-inbox.rows", agentsRows: "t3-agents.rows" };\n`;
put("mods/t3-agents/main.js", `import { KEY } from "./store.js";\nimport { row } from "./rows.js";\nsvg("mods/t3-agents/icons/pin.svg"); openOverlay({ mod: "t3-agents" }); el.id("t3-agents-root");\n`);
put("mods/t3-agents/rows.js", `import { tip } from "./tip.js";\nexport const row = tip;\n`);
put("mods/t3-agents/store.js", store);
put("mods/t3-agents/tip.js", `import { alpha } from "./color.js";\nexport const tip = alpha;\n`);
put("mods/t3-agents/color.js", "export const alpha = 1;\n");
put("mods/t3-agents/icons/pin.svg", "<svg/>");
put("mods/t3-agents/mod.json", "{}\n");
put("mods/t3-inbox/main.js", `import { KEY } from "./store.js";\nrun("t3-inbox.undo"); run("t3-tabs.undo"); // also herdr-t3-inbox\n`);
put("mods/t3-inbox/store.js", store);
put("mods/t3-inbox/check-kit.js", "module.exports = {};\n");
put("mods/t3-inbox/check-inbox.cjs", `require("./check-kit.js"); f.state["t3-inbox.rows"]; load("../t3-agents"); load("../t3-tabs");\n`);
put("mods/t3-files/model.js", "export const filesRoot = 1;\n");
put("mods/t3-tabs/main.js", `import { panel } from "./panel.js";\n`);
put("shared/store.js", store);
put("shared/tip.js", `import { alpha } from "./color.js";\nexport const tip = alpha;\n`);
put("shared/color.js", "// t3-tokens「按钮」, t3-tokens.md「Tooltip」; 「规则」P3\nexport const alpha = 1;\n");
put("shared/panel.js", "export const panel = 1;\n");
for (const f of ["space-arrival", "project"]) put(`shared/${f}.js`, "");
put("shared/check-kit.js", "module.exports = {};\n");
put("shared/check-color.cjs", `require("./check-kit.js");\n`);
put("shared/check-tip.cjs", `require("../mods/t3-tabs/check-kit.js");\n`);
put("shared/check-panel.cjs", "");
put("shared/check-store.cjs", `path.join(__dirname, "icons/pierre");\n`);
put("layouts/herdr-t3.json", layout);
put("layouts/herdr-t3.svg", "<svg/>");
put("types/herdr.d.ts", "");
put("scripts/render-guard.cjs", "");
put("docs/internals/storage.md", "数据存在哪里\n");
put("docs/internals/specs/lists.md", "Rows are 1 apart (t3-tokens「有意不同」).\n");
for (const f of ["AGENTS.md", "GLOSSARY.md", "LICENSE", "README.md"]) put(f, `${f}\n`);
git(up, "init", "-q");
git(up, "add", "-A");
git(up, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "t3");

const dir = tempDir("import"), read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const done = script("import-t3.sh", [up, "--to", dir]);
assert.equal(done.code, 0, done.err);

assert.deepEqual(files(dir), ["LICENSE", "docs/internals/specs/lists.md", "docs/internals/t3-rules.md", "layouts/t3-code-rushi.json",
  "layouts/t3-code-rushi.svg", "mods/rushi-agents/icons/pin.svg", "mods/rushi-agents/main.js", "mods/rushi-agents/mod.json", "mods/rushi-agents/rows.js",
  "mods/rushi-inbox/check-inbox.cjs", "mods/rushi-inbox/main.js", "mods/rushi-links/model.js", "scripts/render-guard.cjs", "shared/check-color.cjs", "shared/check-kit.js",
  "shared/check-panel.cjs", "shared/color.js", "shared/panel.js", "shared/store.js", "shared/tip.js", "tests/fixtures/herdr-t3.json",
  ...["color", "project", "space-arrival", "store"].map((f) => `tests/fixtures/t3-project/${f}.js`), "types/herdr.d.ts"],
  "what the two mods reach, each shared file once; no check that needs a mod we don't have");
assert.match(done.out, /check-tip\.cjs/, "the check left out is named");
assert.match(done.out, /check-store\.cjs/, "as is one needing assets we don't take");

assert.match(read("mods/rushi-agents/main.js"), /"mods\/rushi-agents\/icons\/pin\.svg".*mod: "rushi-agents".*"rushi-agents-root"/);
assert.match(read("mods/rushi-inbox/main.js"), /"rushi-inbox\.undo".*"t3-tabs\.undo".*herdr-t3-inbox/, "our own commands only");
assert.match(read("mods/rushi-inbox/check-inbox.cjs"), /"t3-inbox\.rows".*"\.\.\/rushi-agents".*"\.\.\/t3-tabs"/, "shared state keeps T3's key");
assert.equal(read("shared/store.js"), store, "shared modules keep their code");
assert.equal(read("shared/color.js"), `// t3-tokens "Buttons", t3-tokens.md "Tooltip"; "Rules" P3\nexport const alpha = 1;\n`, "a section goes by its name in our English docs");
assert.equal(read("docs/internals/specs/lists.md"), `Rows are 1 apart (t3-tokens "Differs on purpose").\n`);
{
  // A Chinese section we have no name for stops the import before anything is committed.
  put("shared/color.js", "// t3-tokens「新的一节」\nexport const alpha = 1;\n"); git(up, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qam", "new section");
  const refused = script("import-t3.sh", [up, "--to", tempDir("import")]);
  assert.equal(refused.code, 1); assert.match(refused.err, /新的一节/);
  git(up, "reset", "-q", "--hard", "HEAD~1");
}
assert.equal(read("docs/internals/t3-rules.md"), "AGENTS.md\n");
assert.equal(read("layouts/t3-code-rushi.json"), layout.replace("t3-agents", "rushi-agents").replace("t3-inbox", "rushi-inbox").replace("herdr-t3.svg", "t3-code-rushi.svg"),
  "T3's formatting stays");
assert.equal(read("tests/fixtures/herdr-t3.json"), layout);

const again = tempDir("import");
script("import-t3.sh", [up, "--to", again]);
assert.deepEqual(hashTree(again), hashTree(dir), "the same T3 gives the same files");

// T3's Chinese docs have English ones of ours: the import says when T3 changed what they translate.
// Onto the vendor branch: one commit a T3 version, none when nothing changed, the working tree left alone.
{
  const repo = tempDir("repo");
  fs.mkdirSync(path.join(repo, "scripts"));
  for (const f of ["english.pl", "import-t3.sh", "needs.sh"]) fs.copyFileSync(path.join(__dirname, "../scripts", f), path.join(repo, "scripts", f));
  git(repo, "init", "-qb", "main");
  git(repo, "config", "user.name", "t"); git(repo, "config", "user.email", "t@example.com");
  const run = () => script("import-t3.sh", [up], {}, repo), log = () => git(repo, "log", "--format=%s", "vendor/herdr-t3").split("\n");
  const sha = git(up, "rev-parse", "--short=7", "HEAD");
  const first = run();
  assert.equal(first.code, 0, first.err);
  assert.deepEqual(log(), [`vendor: herdr-t3 ${sha}`]);
  assert.equal(git(repo, "log", "-1", "--format=%b", "vendor/herdr-t3"), git(up, "rev-parse", "HEAD"));
  assert.equal(run().code, 0);
  assert.equal(log().length, 1, "nothing changed, nothing committed");
  put("shared/color.js", "export const alpha = 2;\n");
  const dirty = run();
  assert.equal(dirty.code, 1); assert.match(dirty.err, /uncommitted/);
  git(up, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qam", "color");
  assert.equal(run().code, 0);
  assert.equal(log().length, 2);
  assert.deepEqual(git(repo, "diff", "--name-only", "vendor/herdr-t3~1", "vendor/herdr-t3").split("\n"), ["shared/color.js", "tests/fixtures/t3-project/color.js"]);
  assert.doesNotMatch(run().out, /translat/);
  put("docs/internals/storage.md", "数据存在哪里，怎么读\n"); put("shared/color.js", "export const alpha = 3;\n");
  git(up, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qam", "docs");
  assert.match(run().out, /translat[^]*docs\/internals\/storage\.md/);
  assert.deepEqual(files(path.join(repo, "scripts")), ["english.pl", "import-t3.sh", "needs.sh"]);
  assert.equal(git(repo, "worktree", "list").split("\n").length, 1, "its worktree is gone");
}
console.log("ok: T3's files come in renamed, once each, onto their own branch.");

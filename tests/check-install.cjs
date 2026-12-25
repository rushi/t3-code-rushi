// scripts/install.sh in a throwaway Herdr App home, with a stand-in for herdr-app.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, files, hashTree, script, tempDir } = require("./kit.cjs");

const T3 = ["actions", "agents", "chrome", "files", "home", "inbox", "menu", "new-menu", "pane", "picker", "spaces", "tabs"].map((n) => `t3-${n}`);
const close = { "cmd-w": "overlay.close" };
const KEYS = {
  global: { "cmd-shift-l": "layout.switch" },
  "layout:herdr-t3": { "cmd-shift-s": "t3-tabs.settle", "cmd-shift-l": "t3-tabs.sidebar" },
  "mod:t3-agents": close, "mod:t3-inbox": close,
};

function home({ without = [], keys = KEYS, check = 0 } = {}) {
  const dir = tempDir("home");
  for (const mod of [...T3, "review", "pulls-review"]) if (!without.includes(mod)) {
    fs.mkdirSync(path.join(dir, "mods", mod), { recursive: true });
    fs.writeFileSync(path.join(dir, "mods", mod, "main.js"), `// ${mod}\n`);
  }
  fs.mkdirSync(path.join(dir, "layouts"));
  if (!without.includes("herdr-t3")) fs.writeFileSync(path.join(dir, "layouts/herdr-t3.json"), "{}\n");
  fs.writeFileSync(path.join(dir, "keys.json"), JSON.stringify(keys));
  const bin = tempDir("bin");
  fs.writeFileSync(path.join(bin, "herdr-app"), `#!/bin/sh\nexit ${check}\n`, { mode: 0o755 });
  return {
    dir, install: () => script("install.sh", [], { HERDR_APP_HOME: dir, PATH: `${bin}:${process.env.PATH}` }),
    keys: () => JSON.parse(fs.readFileSync(path.join(dir, "keys.json"), "utf8")), has: (f) => fs.existsSync(path.join(dir, f)),
    // Everything that isn't ours to write.
    others: () => hashTree(dir, (f) => !/rushi|^keys\.json/.test(f)),
  };
}

{
  const h = home(), before = h.others(), done = h.install();
  assert.equal(done.code, 0, done.err);
  for (const f of ["mods/rushi-agents/main.js", "mods/rushi-agents/project.js", "mods/rushi-inbox/project.js", "mods/rushi-links/link.js", "mods/rushi-agents/icons/check.svg",
    "layouts/t3-code-rushi.json", "layouts/t3-code-rushi.svg"]) assert.ok(h.has(f), f);
  assert.deepEqual(files(path.join(h.dir, "mods/rushi-inbox")).filter((f) => /^check|\.d\.ts|jsconfig/.test(f)), [], "no checks or type files");
  assert.deepEqual(h.others(), before, "T3, Review and herdr-t3's layout untouched");
  const keys = h.keys();
  assert.deepEqual(keys["layout:t3-code-rushi"], { ...KEYS["layout:herdr-t3"], "cmd-alt-l": "layout.switch:herdr-t3" });
  assert.deepEqual(keys["layout:herdr-t3"], { ...KEYS["layout:herdr-t3"], "cmd-alt-l": "layout.switch:t3-code-rushi" });
  assert.deepEqual([keys["mod:rushi-agents"], keys["mod:rushi-inbox"], keys["mod:t3-agents"], keys.global], [close, close, close, KEYS.global]);
  const backups = () => files(h.dir).filter((f) => f.startsWith("keys.json.bak-"));
  assert.equal(backups().length, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(h.dir, backups()[0]), "utf8")), KEYS);

  // Again, after the person moved a key and T3 gained one.
  keys["layout:t3-code-rushi"]["cmd-shift-s"] = "t3-tabs.home";
  delete keys["layout:t3-code-rushi"]["cmd-shift-l"];
  keys["layout:herdr-t3"]["cmd-u"] = "t3-tabs.unread";
  fs.writeFileSync(path.join(h.dir, "keys.json"), JSON.stringify(keys));
  fs.writeFileSync(path.join(h.dir, "mods/rushi-agents/old.js"), "");
  assert.equal(h.install().code, 0);
  assert.equal(h.keys()["layout:t3-code-rushi"]["cmd-shift-s"], "t3-tabs.home", "the person's own key stays");
  assert.equal(h.keys()["layout:t3-code-rushi"]["cmd-u"], "t3-tabs.unread", "T3's new key arrives");
  assert.ok(!h.has("mods/rushi-agents/old.js"), "a file we dropped goes");
  assert.equal(h.keys()["layout:t3-code-rushi"]["cmd-shift-l"], undefined, "a key the person removed doesn't come back");

  // T3 renames a command and retires another: ours follow, as the person never touched them.
  const later = h.keys();
  later["layout:herdr-t3"]["cmd-u"] = "t3-tabs.mark-unread";
  delete later["layout:herdr-t3"]["cmd-shift-l"];
  fs.writeFileSync(path.join(h.dir, "keys.json"), JSON.stringify(later));
  assert.equal(h.install().code, 0);
  assert.deepEqual(h.keys()["layout:t3-code-rushi"], { "cmd-shift-s": "t3-tabs.home", "cmd-u": "t3-tabs.mark-unread", "cmd-alt-l": "layout.switch:herdr-t3" });

  // Nothing to change in the keys: no write, no further backup.
  const n = backups().length, text = fs.readFileSync(path.join(h.dir, "keys.json"), "utf8");
  assert.equal(h.install().code, 0);
  assert.deepEqual([backups().length, fs.readFileSync(path.join(h.dir, "keys.json"), "utf8")], [n, text]);
}

{
  const h = home({ keys: { ...KEYS, "layout:herdr-t3": { "cmd-alt-l": "t3-tabs.home" } } });
  assert.equal(h.install().code, 0);
  assert.equal(h.keys()["layout:herdr-t3"]["cmd-alt-l"], "t3-tabs.home", "a cmd-alt-l already in use stays");
  assert.equal(h.keys()["layout:t3-code-rushi"]["cmd-alt-l"], "layout.switch:herdr-t3");
}

// keys.json put back from the installer's own backup, or reset by Herdr and refilled by T3's update: our sections are gone, which
// isn't the person taking each key out.
for (const [what, reset] of [["the backup", () => KEYS], ["a reset", () => ({ global: {}, "layout:herdr-t3": KEYS["layout:herdr-t3"], "mod:t3-agents": close, "mod:t3-inbox": close })]]) {
  const h = home();
  h.install();
  const first = h.keys();
  fs.writeFileSync(path.join(h.dir, "keys.json"), JSON.stringify(reset()));
  assert.equal(h.install().code, 0);
  for (const s of ["layout:t3-code-rushi", "layout:herdr-t3", "mod:rushi-agents", "mod:rushi-inbox"]) assert.deepEqual(h.keys()[s], first[s], `after ${what}: ${s}`);
}

// The person's own edits to the installed layout are kept beside the new one; an untouched one just gives way.
{
  const h = home(), at = path.join(h.dir, "layouts/t3-code-rushi.json"), kept = () => files(path.join(h.dir, "layouts")).filter((f) => f.startsWith("t3-code-rushi.json.bak-"));
  h.install(); h.install();
  assert.deepEqual(kept(), []);
  const edited = fs.readFileSync(at, "utf8").replace('"type": "row"', '"type": "row", "theme": "ink"');
  fs.writeFileSync(at, edited);
  const done = h.install();
  assert.deepEqual(kept().map((f) => fs.readFileSync(path.join(h.dir, "layouts", f), "utf8")), [edited]);
  assert.match(done.out, /t3-code-rushi\.json\.bak-/, "and it says so");
  assert.equal(fs.readFileSync(at, "utf8"), fs.readFileSync(path.join(ROOT, "layouts/t3-code-rushi.json"), "utf8"));
}

for (const [what, options, says] of [["a missing T3 mod", { without: ["t3-tabs"] }, /t3-tabs/], ["no Review", { without: ["review"] }, /review/],
  ["no herdr-t3 layout", { without: ["herdr-t3"] }, /herdr-t3/], ["a mod Herdr refuses", { check: 1 }, /rushi-agents/]]) {
  const h = home(options), before = hashTree(h.dir), done = h.install();
  assert.equal(done.code, 1, what);
  assert.match(done.err, says, what);
  assert.deepEqual(hashTree(h.dir), before, `${what}: nothing written`);
}
{
  const h = home();
  fs.writeFileSync(path.join(h.dir, "keys.json"), "{ broken");
  const before = hashTree(h.dir), done = h.install();
  assert.equal(done.code, 1); assert.match(done.err, /keys\.json/);
  assert.deepEqual(hashTree(h.dir), before, "unreadable keys: nothing written");
}
console.log("ok: installs beside T3, keeps the person's keys, and writes nothing when it can't finish.");

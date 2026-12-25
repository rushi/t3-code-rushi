// .herdr.json's icon (shared/icon-config.js), looked up through project.js on real folders, and how it's shared with T3's mods (icon-share.js).
const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const kit = require("../shared/check-kit.js");
const { ROOT, git, tempDir } = require("./kit.cjs");

const source = (dir, names) => names.map((f) => kit.strip(fs.readFileSync(path.join(dir, f), "utf8"))).join("\n");
const OURS = source(path.join(ROOT, "shared"), ["store.js", "color.js", "space-arrival.js", "icon-config.js", "project.js", "icon-share.js"]);
const ICONS = "t3.spaceIcons";
// Until no file or command is out, three turns in a row.
let out = 0;
const counted = async (work) => { out++; try { return await work; } finally { out--; } };
const settle = async () => { for (let still = 0; still < 3; still = out ? 0 : still + 1) await new Promise((done) => setTimeout(done, 1)); };

// One Herdr: mods in it share state and globalThis. `spaces`: name -> folder, live.
function herdr(spaces, { checking = false } = {}) {
  const h = { now: 1e6, visible: true, state: {}, configs: [], scans: [], app: tempDir("app"), folders: spaces, checking };
  const list = () => Object.entries(h.folders).map(([name, folder]) => ({ id: name, name, folder, machine: null, tabs: [] }));
  h.context = vm.createContext({
    image: (src) => kit.elements()("image", src), svg: (src) => kit.elements()("svg", src), h_flex: kit.elements(),
    checking: () => h.checking, settings: () => ({}), run() {}, spaces: list, panes: () => [],
    shared: (k) => h.state[k], setShared: (k, v) => { h.state[k] = JSON.parse(JSON.stringify(v)); }, appHome: () => h.app,
    // As Herdr's: null for a missing file, and it throws for one that isn't text.
    readTextFile: (p) => counted(fs.promises.readFile(p).then((b) => new TextDecoder("utf-8", { fatal: true }).decode(b), () => null)),
    window: () => ({ visible: h.visible }),
    exec: (cmd, args, { cwd } = {}) => counted(new Promise((done) => {
      if (args[1].includes("rev-parse")) (args[1].includes(".herdr.json") ? h.configs : h.scans).push(args.slice(3));
      execFile(cmd, args, { cwd, maxBuffer: 1e8 }, (e, stdout) => done({ code: e ? e.code ?? 1 : 0, stdout }));
    })),
    fs: { exists: async (p) => fs.existsSync(p), mkdir: (...a) => counted(fs.promises.mkdir(...a)), writeFile: (...a) => counted(fs.promises.writeFile(...a)) },
    Buffer, createHash, Date: { now: () => h.now },
  });
  const load = (src, names) => vm.runInContext(`(() => {\n${src}\nreturn { ${names} };\n})()`, h.context);
  h.ours = load(OURS, "projectMark, readIconPath, refreshIcons, keepIconsFresh");
  h.loadT3 = () => load(source(path.join(ROOT, "tests/fixtures/t3-project"), ["store.js", "color.js", "space-arrival.js", "project.js"]), "projectMark");
  h.space = (name) => list().find((s) => s.name === name);
  h.draw = (mod = h.ours) => { for (const s of list()) mod.projectMark("mods/x", s, 16, { background: "#000000" }, [], false); };
  // The bytes of the icon every mod shows for a space, or null for its letter.
  h.icon = (name) => {
    const at = h.state[ICONS]?.[JSON.stringify([null, h.folders[name]])];
    return at ? fs.readFileSync(path.join(h.app, at), "utf8") : null;
  };
  return h;
}

const put = (root, name, text) => { fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true }); fs.writeFileSync(path.join(root, name), text); };
const config = (icon) => JSON.stringify({ icon });
function shop() {
  const root = path.join(tempDir("icons"), `my "shop" app`);
  put(root, "brand/logo.svg", "BRAND"); put(root, "apps/admin/icon.png", "ADMIN"); put(root, "apps/admin/src/x.js", ""); put(root, "apps/web/x.js", "");
  put(root, ".herdr.json", config("brand/logo.svg")); put(root, "apps/admin/.herdr.json", config("icon.png"));
  git(root, "init", "-q");
  return root;
}

{
  const { readIconPath } = herdr({}).ours, at = (dir, icon) => readIconPath(dir, config(icon));
  assert.equal(at(".", "brand/logo.svg"), "brand/logo.svg");
  assert.equal(at("./apps/admin", "icon.png"), "apps/admin/icon.png");
  assert.equal(at("./apps/admin", "../../brand/logo.SVG"), "brand/logo.SVG");
  assert.equal(at(".", "./a b/logo.webp"), "a b/logo.webp");
  for (const icon of ["../other/logo.svg", "/etc/logo.svg", "logo.icns", "logo", ""]) assert.equal(at(".", icon), null, `unusable: ${icon}`);
  for (const text of [null, "", "{", "[]", "null", "3", "{}", '{"icon":3}']) assert.equal(readIconPath(".", text), undefined, `names none: ${text}`);
}

(async () => {
  {
    const root = shop(), link = path.join(tempDir("link"), "admin");
    fs.symlinkSync(path.join(root, "apps/admin"), link);
    const h = herdr({ admin: `${root}/apps/admin/src`, web: `${root}/apps/web`, top: root, linked: link });
    h.draw(); await settle();
    assert.deepEqual(["admin", "web", "top", "linked"].map(h.icon), ["ADMIN", "BRAND", "BRAND", "ADMIN"], "the nearest .herdr.json, up to the project's top");
    assert.deepEqual([h.configs.length, h.scans.length], [1, 0], "one command for them all, and none of T3's");
  }
  {
    const root = shop();
    put(root, "favicon.svg", "FAVICON");
    put(root, "apps/admin/.herdr.json", "{ broken");
    put(root, "apps/web/.herdr.json", config("gone.svg"));
    const h = herdr({ admin: `${root}/apps/admin`, web: `${root}/apps/web` });
    h.draw(); await settle();
    assert.equal(h.icon("admin"), "BRAND", "one that names no icon is passed over");
    assert.equal(h.icon("web"), "FAVICON", "a missing file leaves it to T3's lookup, not to the .herdr.json above");
    assert.deepEqual(kit.plain(h.scans), [[`${root}/apps/web`]], "T3 is asked only for what's left");
  }
  {
    // One that can't be read costs only itself its icon.
    const bad = shop(), good = shop();
    fs.writeFileSync(path.join(bad, ".herdr.json"), Buffer.from([0xff, 0xfe, 0x00]));
    put(bad, "favicon.svg", "FAVICON");
    const h = herdr({ bad, good });
    h.draw(); await settle();
    assert.deepEqual([h.icon("bad"), h.icon("good")], ["FAVICON", "BRAND"]);
  }
  {
    // Behind other windows or minimized, nothing is looked up; back in view, it is.
    const h = herdr({ top: shop() });
    h.visible = false; h.ours.refreshIcons(); await settle();
    assert.deepEqual(h.configs, []);
    h.visible = true; h.ours.refreshIcons(); await settle();
    assert.equal(h.icon("top"), "BRAND");
  }
  {
    // Outside Git a folder is its own project.
    const root = tempDir("plain");
    put(root, ".herdr.json", config("up.svg")); put(root, "up.svg", "UP"); put(root, "own/.herdr.json", config("own.svg")); put(root, "own/own.svg", "OWN"); put(root, "bare/x", "");
    const h = herdr({ own: `${root}/own`, bare: `${root}/bare` });
    h.draw(); await settle();
    assert.deepEqual([h.icon("own"), h.icon("bare")], ["OWN", null]);
  }
  {
    // An edit shows at the next look, a minute on; so does taking the file away.
    const root = shop(), h = herdr({ top: root });
    h.draw(); await settle();
    put(root, ".herdr.json", config("apps/admin/icon.png"));
    h.now += 59000; h.draw(); await settle();
    assert.equal(h.icon("top"), "BRAND");
    h.now += 2000; h.draw(); await settle();
    assert.equal(h.icon("top"), "ADMIN");
    fs.unlinkSync(path.join(root, ".herdr.json"));
    h.now += 61000; h.draw(); await settle();
    assert.equal(h.icon("top"), null);
  }
  {
    // T3's own project.js beside ours: it would find FAVICON.
    const root = shop();
    put(root, "favicon.svg", "FAVICON");
    const h = herdr({ top: root }), t3 = h.loadT3();
    h.ours.refreshIcons(); await settle();
    assert.equal(h.icon("top"), "BRAND", "a space no list drew is looked up too");
    h.ours.refreshIcons();
    const before = h.configs.length;
    for (let s = 0; s < 1200; s += 30) { h.now += 30000; h.ours.refreshIcons(); await settle(); h.draw(t3); await settle(); }
    await settle();
    const own = h.configs.length - before;
    assert.ok(own >= 19 && own <= 21, `${own} looks in 20 minutes, one a minute`);
    assert.equal(h.scans.length, 0, "none of T3's own");
    assert.equal(h.icon("top"), "BRAND");

    h.state[ICONS] = { [JSON.stringify([null, root])]: null };
    h.ours.refreshIcons();
    assert.equal(h.icon("top"), "BRAND", "T3's answer, come late, is put right");

    // Another layout: ours no longer runs, and T3 finds its own again.
    h.now += 601000; h.draw(t3); await settle();
    assert.equal(h.icon("top"), "FAVICON");
  }
  {
    const h = herdr({ top: shop() }, { checking: true });
    h.ours.refreshIcons(); h.draw(); await settle();
    assert.deepEqual([h.scans, h.state], [[], {}], "a check looks nothing up");
  }
  {
    const h = herdr({ top: shop() }), timers = [];
    h.ours.keepIconsFresh({ timer: { after: (ms, fn) => timers.push(["after", ms, fn]), every: (ms, fn) => timers.push(["every", ms, fn]) } });
    assert.ok(timers.some(([kind, ms]) => kind === "every" && ms === 30000), "inside the minute T3 waits before it looks again");
    timers.find(([kind]) => kind === "after")[2]();
    await settle();
    assert.equal(h.icon("top"), "BRAND");
  }
  console.log("ok: .herdr.json names a project's icon, and T3's mods show the same.");
})().catch((e) => { console.error(e); process.exitCode = 1; });

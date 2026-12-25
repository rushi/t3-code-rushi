// mods/rushi-links: which Cmd-clicked terminal links open in Files, in a fake Herdr over real files.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const vm = require("node:vm");
const kit = require("../shared/check-kit.js");
const { tempDir, put, readMod } = require("./kit.cjs");

const read = readMod("rushi-links");
const dir = tempDir("links"), at = (p) => `${dir}/${p}`;
for (const file of ["shop/README.md", "shop/docs/a.md", "shop/my notes: 1.md", "shop/a.pdf", "shop/A.ZIP", "shop/a.heic", "shopx/a.md", "other/x.md", "home/repo/src/a.md"]) {
  put(dir, file, "");
}

function links({ folder = at("shop"), cwd = folder, slots = ["panel-empty", "files"] } = {}) {
  const h = { calls: [], state: {} };
  const panel = { id: "panel", hidden: true }, body = { id: "panel-body", children: slots.map((id) => ({ id })) };
  // Herdr lets a handler's own `fs` read under home only, and these files aren't there.
  const refuse = async (p) => { throw new Error(`\`${p}\` is outside every granted read root`); };
  const context = vm.createContext({
    home: () => at("home"), layout: () => ({ id: "root", children: [{ id: "work" }, panel, body] }),
    spaces: () => [{ id: "shop", folder, machine: null, active: true, tabs: [{ id: "tab", active: true }] }, { id: "api", folder: at("other"), machine: null, tabs: [] }],
    panes: () => [{ tab: "tab", terminal: "t1", cwd }], focused: () => null, window: () => ({ buttons: false }),
    shared: (k) => h.state[k] ?? null, setShared: (k, v) => { h.state[k] = v; }, run: (...a) => h.calls.push(a), fs: { exists: refuse, readdir: refuse },
    exec: async (command, args) => {
      try { return { code: 0, stdout: execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }) }; }
      catch (error) { return { code: error.status, stdout: "" }; }
    },
  });
  // The two modules opening a file barely touches, stubbed: whole, they bring the tree, whose names collide in one scope.
  const own = (name) => ({ "button.js": "const GROUP_GAP = 8;", "file-listing.js": "const join = () => {};" })[name] ?? null;
  vm.runInContext(kit.bundle(read, "link.js", own), context);
  h.click = (file, { link, space = "shop" } = {}) => context.handleLink({ link: link ?? { kind: "file", raw: file, path: file }, source: { space } });
  h.ran = (name, args) => h.calls.some((c) => c[0] === name && JSON.stringify(c[1]) === JSON.stringify(args));
  return h;
}

(async () => {
  {
    const h = links();
    assert.equal(await h.click(at("shop/docs/a.md")), "handled");
    assert.equal(h.state["t3.panels"].shop.active, "file:docs/a.md");
    assert.equal(h.state["t3.panels"].shop.open, true);
    assert.ok(h.ran("layout.select", { stack: "panel-body", child: "files" }));
    assert.ok(h.ran("layout.show", { id: "panel" }));
    assert.equal(h.calls.at(-1)[0], "t3-files.open:docs/a.md", "a live Files copy is told too: it may just have dropped the tab");

    assert.equal(await h.click(at("shop/my notes: 1.md")), "handled");
    assert.equal(h.state["t3.panels"].shop.active, "file:my notes: 1.md");
  }

  // Herdr joins the terminal's folder and the path as printed: one tab for the file, however it was spelled.
  for (const spelled of ["shop/./README.md", "shop/docs/../README.md"]) {
    const h = links();
    assert.equal(await h.click(at(spelled)), "handled", spelled);
    assert.equal(h.state["t3.panels"].shop.active, "file:README.md", spelled);
  }

  const passed = [
    ["a web address", null, { link: { kind: "url", raw: "https://x.test", url: "https://x.test" } }],
    ["another machine's file", null, { link: { kind: "file", raw: "a.md", path: null } }],
    ["a space not in view", at("shop/docs/a.md"), { space: "api" }],
    ["a sibling sharing the prefix", at("shopx/a.md")], ["out through `..`", at("shop/../other/x.md")], ["the root itself", at("shop")],
    ["a missing file", at("shop/nope.md")], ["a missing folder", at("shop/nope/a.md")], ["a folder", at("shop/docs")],
    ["a binary", at("shop/a.pdf")], ["a binary in capitals", at("shop/A.ZIP")], ["a picture Files can't draw", at("shop/a.heic")],
  ];
  for (const [what, file, extra] of passed) {
    const h = links();
    assert.equal(await h.click(file, extra), "pass", what);
    assert.deepEqual([h.calls, h.state], [[], {}], `${what}: nothing touched`);
  }

  // Herdr adds a link handler to the person's other layouts too: Herdr's own Files page has no tabs to open it in.
  {
    const h = links({ slots: ["files"] });
    assert.equal(await h.click(at("shop/README.md")), "pass");
    assert.deepEqual([h.calls, h.state], [[], {}]);
  }

  // Deeper inside the space's folder, Files stays rooted at that folder.
  {
    const h = links({ cwd: at("shop/docs") });
    assert.equal(await h.click(at("shop/docs/a.md")), "handled");
    assert.equal(h.state["t3.panels"].shop.active, "file:docs/a.md");
  }

  // Anywhere else Files may keep a root only it knows: a path from a guessed one could open another file of the same name.
  const unsure = [
    ["a space started in `~`", { folder: at("home"), cwd: at("home/repo/src") }, at("home/repo/src/a.md")],
    ["a space in `~` itself", { folder: at("home") }, at("home/repo/src/a.md")],
    ["a terminal outside the space's folder", { cwd: at("other") }, at("other/x.md")],
    ["a space with no folder", { folder: "", cwd: at("shop") }, at("shop/README.md")],
  ];
  for (const [what, where, file] of unsure) {
    const h = links(where);
    assert.equal(await h.click(file), "pass", what);
    assert.deepEqual([h.calls, h.state], [[], {}], `${what}: nothing touched`);
  }

  console.log("ok: a Cmd-clicked file under Files' root opens in Files; everything else passes.");
})().catch((error) => { console.error(error); process.exit(1); });

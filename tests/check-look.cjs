// shared/look.js: the sidebar's options, as the layout declares them.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const kit = require("../shared/check-kit.js");
const { ROOT } = require("./kit.cjs");
const layout = JSON.parse(fs.readFileSync(path.join(ROOT, "layouts/t3-code-rushi.json"), "utf8"));

let options = {};
const context = vm.createContext({ layoutOptions: () => options });
vm.runInContext(kit.strip(fs.readFileSync(path.join(ROOT, "shared/look.js"), "utf8")) + "\nglobalThis.look = { sidebarLook, styleTitle };", context);
const look = (o) => { options = o; return kit.plain(context.look.sidebarLook()); };

const standard = { font: "Inter Tight", size: 13, spins: true, foldOnClick: false };
assert.deepEqual(look({}), standard);
assert.deepEqual(look({ sidebar_font: "interface", sidebar_font_size: "12", working_mark: "dashed", folder_click: "fold" }),
  { font: null, size: 12, spins: false, foldOnClick: true });
assert.equal(look({ sidebar_font_size: "huge" }).size, 13, "a size that isn't one");
assert.deepEqual(look(Object.fromEntries(Object.entries(layout.options).map(([id, o]) => [id, o.default]))), standard, "the layout's defaults are the ones used without it");
for (const id of ["sidebar_font", "sidebar_font_size", "working_mark", "folder_click"]) {
  const o = layout.options[id];
  assert.ok(o.choices.length >= 2 && o.choices.length <= 6 && o.choices.some((c) => c.value === o.default), `${id}: Herdr takes two to six, the default among them`);
}

const element = kit.elements(), styled = (l) => context.look.styleTitle(element(), l).style;
assert.deepEqual(styled(standard), { text_size: 13, font_family: "Inter Tight" });
assert.deepEqual(styled({ ...standard, font: null }), { text_size: 13 }, "the interface font: none named");
assert.deepEqual(fs.readdirSync(path.join(ROOT, "mods/rushi-agents/fonts")).sort(), ["InterTight-OFL.txt", "InterTight.ttf"], "the default font comes with the layout, its license beside it");
console.log("ok: the sidebar's look follows the layout's options.");

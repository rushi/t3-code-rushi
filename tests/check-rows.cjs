// The Lists sidebar's rows (rushi-agents), drawn whole by its own view in a fake Herdr: grouped by space unless a case says otherwise.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const kit = require("../shared/check-kit.js");
const { ROOT } = require("./kit.cjs");
const element = kit.elements({ args: "auto" }), { find, fire, walk, strings } = kit;

const PROGRAMS = { claude: { key: "claude", name: "Claude Code", agent: true, icon: "icons/claude.svg" }, omp: { key: "omp", name: "Oh My Pi", agent: true, icon: "icons/omp.svg" } };
const read = (name) => fs.readFileSync([`mods/rushi-agents/${name}`, `shared/${name}`].map((f) => path.join(ROOT, f)).find((f) => fs.existsSync(f)), "utf8");
const SOURCE = kit.bundle(read, "main.js", (name, src) => name === "button.js"
  ? `const { button, radiusOf, GROUP_GAP } = (() => {\n${kit.strip(src)}\nreturn { button, radiusOf, GROUP_GAP }; })();` : null);
const t = { background: "#000000", foreground: "#ffffff", dim: "DIM", muted: "MUTED", working: "WORKING", blocked: "#ffff00", done: "DONE", idle: "IDLE", ansi1: "#ff0000", hover: "HOVER", selected: "SELECTED", input: "INPUT" };

/** `agents`: { address, space, status, program?, title?, parent? }; one with a parent is a sub-agent without a pane. */
function sidebar({ agents, sort = "grouped", options = {}, pins = [], focused = null }) {
  const h = { calls: [], menus: [], data: new Map(), now: 1e9 };
  const state = { "agents.sort": sort, "t3.pins": pins, "t3.spaceIcons": {} };
  const program = (a) => PROGRAMS[a.program ?? "claude"], names = [...new Set(agents.map((a) => a.space))];
  const top = agents.filter((a) => !a.parent), quiet = { cancel() {} };
  const cx = { notify() {}, stop_propagation() {}, spawn() {}, focus_handle: () => ({ focus() {}, is_focused: () => false }), timer: { every: () => quiet, after: () => quiet }, bind_keys() {} };
  const context = vm.createContext({
    View: class {}, div: element, svg: (src) => element("svg", src), image: (src) => element("image", src), h_flex: element, v_flex: element,
    Popup: { new: (id, child) => element().id(id).child(child) }, ScrollHandle: { new: () => ({ scroll_to_item() {}, release() {} }) },
    checking: () => true, theme: () => t, settings: () => ({}), props: () => ({}), layoutOptions: () => options, keys: () => [], machines: () => [], home: () => "/home/me",
    window: Object.assign(() => ({ platform: "macos", active: true }), { mouse_position: () => ({ x: 0, y: 0 }), viewport_size: () => ({ width: 1200, height: 800 }) }),
    layout: () => ({ id: "sidebar", children: [{ id: "sidebar-lists", active: "lists" }] }), nextCommand: () => new Promise(() => {}),
    agents: () => top.map((a) => ({ address: a.address, tab: `tab-${a.address}`, pane: `pane-${a.address}`, space: a.space, space_name: a.space, status: a.status, title: a.title,
      program: program(a), focused: a.address === focused, pane_name: null, seq: 0 })),
    terminals: () => agents.map((a) => ({ address: a.address, state: "live", status: a.status, program: program(a), title: a.title, name: a.parent ? a.title : null, parent: a.parent ?? null, labels: {} })),
    spaces: () => names.map((name) => ({ id: name, name, folder: `/w/${name}`, machine: null, tabs: top.filter((a) => a.space === name).map((a) => ({ id: `tab-${a.address}`, name: "1", named: false, changed_at: h.now - 300000 })) })),
    panes: () => top.map((a) => ({ pane: `pane-${a.address}`, tab: `tab-${a.address}`, terminal: a.address, cwd: `/w/${a.space}` })),
    focused: () => ({ agent: focused }), shared: (k) => state[k] ?? null, setShared: (k, v) => { state[k] = v; }, setAgentOrder() {}, run: (...a) => h.calls.push(a),
    openOverlay: (o) => { h.menus.push(o); }, closeOverlay() {}, notify() {}, hc: async () => ({ code: 0 }), exec: async () => ({ code: 1, stdout: "" }), readTextFile: async () => null, appHome: () => "/app",
    localStorage: { getItem: (k) => h.data.get(k) ?? null, setItem: (k, v) => h.data.set(k, v), removeItem: (k) => h.data.delete(k) }, Buffer, createHash: () => null, fs: {}, Date: { now: () => h.now },
  });
  vm.runInContext(SOURCE, context);
  const view = new context.Mod();
  view.init({}, cx);
  h.render = () => (h.tree = view.render(cx));
  h.fire = (id, event, ...args) => { fire(find(h.tree, id), event, ...args, cx); return h.render(); };
  h.row = (address) => find(h.tree, `ag-${address}`) ?? find(h.tree, `sub-${address}`);
  h.title = (address, text) => walk(h.row(address)).find((n) => n.items?.length === 1 && n.items[0] === text);
  h.mark = (address) => { const at = find(h.tree, `status-${address}`) ?? find(h.tree, `sub-status-${address}`); return walk(at).find((n) => n.kind === "svg" || n.style.rounded_full !== undefined || n.items[0] === "!"); };
  h.view = view;
  h.render();
  return h;
}

const AGENTS = [
  { address: "t1", space: "shop", status: "working", title: "✳ Fix the refund rounding" },
  { address: "t2", space: "shop", status: "idle", title: "Theme trimming review" },
  { address: "t3", space: "shop", status: "working", program: "omp", title: "π ⠋ Port the tabs" },
  { address: "t4", space: "api", status: "done", title: "Publish the package" },
  { address: "t5", space: "api", status: "blocked", title: "Drop the old table" },
];

{
  const h = sidebar({ agents: AGENTS });
  for (const [address, text] of [["t1", "Fix the refund rounding"], ["t3", "Port the tabs"], ["t4", "Publish the package"]]) {
    const { font_family, text_size } = h.title(address, text).style;
    assert.deepEqual([font_family, text_size], ["Avenir Next Condensed", 14], text);
  }
  assert.equal(walk(h.row("t1")).find((n) => n.items?.[0] === "5m").style.font_family, undefined, "the time keeps the interface font");
  for (const address of ["t1", "t3"]) assert.deepEqual([h.mark(address).source, h.mark(address).style.spin, h.mark(address).style.text_color], ["mods/rushi-agents/icons/spinner.svg", 900, "WORKING"], address);
  assert.deepEqual([h.mark("t2").style.size, h.mark("t2").style.border, h.mark("t2").style.border_color], [7, 1.5, "IDLE"]);
  assert.deepEqual([h.mark("t4").style.size, h.mark("t4").style.bg], [7, "DONE"]);
  assert.deepEqual(h.mark("t5").items, ["!"]);
}
{
  const h = sidebar({ agents: AGENTS, options: { sidebar_font: "interface", sidebar_font_size: "12", working_mark: "dashed" } });
  const { font_family, text_size } = h.title("t1", "Fix the refund rounding").style;
  assert.deepEqual([font_family, text_size], [undefined, 12]);
  assert.deepEqual([h.mark("t1").source, h.mark("t1").style.spin], ["mods/rushi-agents/icons/circle-dashed.svg", undefined]);
}
{
  const h = sidebar({ agents: [...AGENTS, { address: "t9", space: "shop", status: "working", parent: "t1", title: "Read the ledger" }] });
  h.fire("fold-t1", "on_click", {});
  assert.equal(h.title("t9", "Read the ledger").style.font_family, "Avenir Next Condensed", "a sub-agent's too");
  assert.equal(h.mark("t9").style.spin, 900);
}
console.log("ok: Lists' rows, in the font and with the marks the options give.");

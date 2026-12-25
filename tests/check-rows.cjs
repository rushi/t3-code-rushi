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

// A folder is a label, not a row: nothing about it answers a click but its arrow, and right-click still opens the space's menu.
const heading = (h, id) => find(h.tree, id), left = (row) => row.style.pl ?? row.style.px;
{
  const h = sidebar({ agents: AGENTS }), head = heading(h, "sp-shop"), arrow = find(head, "chevron-sp-shop");
  assert.deepEqual([head.handlers.on_click, head.style.role, head.hoverStyle, head.style.active], [undefined, undefined, {}, undefined]);
  const name = walk(head).find((n) => n.items?.length === 1 && n.items[0] === "shop");
  assert.deepEqual([name.style.text_size ?? head.style.text_size, name.style.text_color ?? head.style.text_color], [12, "DIM"]);
  assert.equal(walk(head).find((n) => n.style.rounded === 4 && n.style.size)?.style.size, 16, "the project's mark, its size and color kept");
  assert.deepEqual([arrow.style.h, arrow.style.w, arrow.style.role, arrow.style.accessibility_label], [28, 28, "button", "Collapse shop"]);
  h.fire("sp-shop", "on_mouse_down:right", {});
  assert.deepEqual([h.menus.length, h.calls], [1, []], "the space's menu");

  h.fire("chevron-sp-shop", "on_click", {});
  assert.deepEqual([h.row("t1"), h.row("t2"), h.row("t3")], [null, null, null], "its arrow folds it");
  assert.ok(h.row("t4"), "only it");
  assert.ok(strings(heading(h, "sp-shop")).includes("3"), "folded, how many it hides");
  assert.equal(find(h.tree, "chevron-sp-shop").style.accessibility_label, "Expand shop");
  assert.ok(walk(heading(h, "sp-shop")).some((n) => n.style.role === "status" && n.style.bg === "WORKING"), "and that one of them is at work");
  h.fire("chevron-sp-shop", "on_click", {});
  assert.ok(h.row("t1"));
}
{
  const h = sidebar({ agents: AGENTS, options: { folder_click: "fold" } });
  let bubbled = 0;
  assert.ok(heading(h, "sp-shop").hoverStyle.bg);
  h.fire("sp-shop", "on_click", {}); assert.equal(h.row("t1"), null, "a click on its name folds it, when asked to");
  fire(find(h.tree, "chevron-sp-shop"), "on_click", {}, { stop_propagation() { bubbled++; }, notify() {} }); h.render();
  assert.ok(h.row("t1")); assert.equal(bubbled, 1, "the arrow's click isn't the name's too, which would fold it back");
}
{
  // Sessions stand 26 in from their folder; with no folder above, they don't.
  const kid = { address: "t9", space: "shop", status: "working", parent: "t1", title: "Read the ledger" };
  const line = (h) => walk(h.row("t9")).find((n) => n.style.h === 22).style.left;
  const grouped = sidebar({ agents: [...AGENTS, kid] }), priority = sidebar({ agents: [...AGENTS, kid], sort: "priority" }), pinned = sidebar({ agents: [...AGENTS, kid], pins: ["t1"] });
  for (const h of [grouped, priority, pinned]) h.fire("fold-t1", "on_click", {});
  assert.deepEqual([left(grouped.row("t1")), left(grouped.row("t3")), left(grouped.row("t9")), line(grouped)], [34, 34, 54, 41.25]);
  assert.deepEqual([left(priority.row("t1")), left(priority.row("t9")), line(priority)], [8, 28, 15.25]);
  assert.deepEqual([left(pinned.row("t1")), left(pinned.row("t9")), left(pinned.row("t2"))], [8, 28, 34], "Pinned has no folder above it");
}
{
  // "Pinned" and the priority sections fold by their arrow alone too. Idle starts folded.
  const h = sidebar({ agents: AGENTS, sort: "priority", pins: ["t4"] });
  for (const id of ["pinned", "sec-2", "sec-1"]) assert.equal(heading(h, id).handlers.on_click, undefined, id);
  assert.deepEqual([h.row("t2"), strings(heading(h, "sec-1"))], [null, ["Idle", "1"]]);
  h.fire("chevron-sec-1", "on_click", {}); assert.ok(h.row("t2"));
  h.fire("chevron-pinned", "on_click", {}); assert.equal(h.row("t4"), null);
}
{
  // A click anywhere on a session opens it.
  const h = sidebar({ agents: AGENTS });
  h.fire("ag-t3", "on_click", {});
  assert.deepEqual(h.calls.map(kit.plain), [["agent.focus", { terminal: "t3" }]]);
}
console.log("ok: Lists' folders and sessions, apart to the eye and to a click.");

// layouts/t3-code-rushi.json against the herdr-t3 layout it comes from: T3's mods and Review find their places by node id.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, findNode } = require("./kit.cjs");
const load = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const ours = load("layouts/t3-code-rushi.json"), t3 = load("tests/fixtures/herdr-t3.json");

const ids = (n) => [n.id, ...(n.children ?? []).flatMap(ids)].filter(Boolean);
assert.deepEqual(ids(ours).filter((id) => id !== "review").sort(), ids(t3).sort());
assert.deepEqual(["agents", "inbox", "review"].map((id) => findNode(ours, id)?.content.mod), ["rushi-agents", "rushi-inbox", "review"]);
assert.deepEqual(ours.link_handlers, ["rushi-links"]);
assert.ok(findNode(ours, "panel-body").children.some((n) => n.id === "review"), "Review is a page of the space panel");
assert.deepEqual(findNode(ours, "inbox").content.props, findNode(t3, "inbox").content.props);
assert.equal(ours.title, "T3 Code (Rushi)");
assert.equal(findNode(ours, "sidebar-lists").active, "lists", "opens on Spaces and Agents; T3 opens on the Inbox");
assert.ok(fs.existsSync(path.join(ROOT, ours.preview)));
// T3's own mods read these.
for (const [id, option] of Object.entries(t3.options)) assert.deepEqual(ours.options[id], option);
console.log("ok: the layout keeps T3's structure, with our two sidebars and Review.");

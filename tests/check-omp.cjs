// omp's titles in name.js: "π: <what it's on>" at rest, or "π <a mark or a spinner's frame> <what it's on>", bare "π" with nothing.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { strip } = require("../shared/check-kit.js");
const { ROOT } = require("./kit.cjs");

const omp = { name: "Oh My Pi", key: "omp", agent: true }, pi = { name: "Pi", key: "pi", agent: true };
const tab = { id: "b", name: "1", named: false };
const context = vm.createContext({ terminals: () => [{ address: "t2", state: "live", status: "working", program: omp, labels: {} }],
  spaces: () => [{ id: "s1", name: "Shop", tabs: [tab] }], agents: () => [{ address: "t2", tab: "b" }], shared: () => null });
vm.runInContext(strip(fs.readFileSync(path.join(ROOT, "shared/name.js"), "utf8")) + "\nglobalThis.namer = namer;", context);
const named = (title, program = omp) => context.namer()({ address: "t2", tab: "b", title, cwd: "/w/admin", program, status: "working" });

for (const mark of ["π: ", "π > ", "π ⠋ ", "π - ", "π | ", "π ! ", "🔵 π > "]) assert.equal(named(`${mark}Port the tabs`), "Port the tabs", mark);
for (const title of ["π > admin", "π: admin", "π >", "π", ""]) assert.equal(named(title), "Oh My Pi", `says nothing the space doesn't: ${title}`);
assert.equal(named("π day plan"), "π day plan", "a title that only starts with the letter");
assert.equal(named("Port the tabs"), "Port the tabs");
assert.equal(named("π - Port the tabs - admin", pi), "Port the tabs", "Pi's own form is still Pi's");
tab.named = true; tab.name = "Release";
assert.equal(named("π > Port the tabs"), "Release", "a tab someone named, omp alone in it");
console.log("ok: omp goes by what it's on.");

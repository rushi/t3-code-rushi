// T3's own mods (the tab bar, New, Go to) look icons up without .herdr.json and write what they find where ours is.
import { checking, panes, setShared, shared, spaces, window } from "herdr";
import { foundIcons } from "./icon-config.js";
import { iconKey, projectIcon } from "./project.js";
import { KEY } from "./store.js";

export function refreshIcons() {
  if (checking()) return;
  const ps = panes(), found = foundIcons(), fix = {};
  // When any of T3's copies last looked at a folder. Told it was just now, none looks again for a minute.
  const looked = /** @type {any} */ (globalThis).t3ProjectLooked ??= new Map();
  const watched = window()?.visible !== false;
  for (const s of spaces()) {
    if (watched) projectIcon(s, ps);
    const key = iconKey(s, ps);
    if (!found.has(key)) continue;
    looked.set(key, Date.now());
    if (shared(KEY.spaceIcons)?.[key] !== found.get(key)) fix[key] = found.get(key);
  }
  if (Object.keys(fix).length) setShared(KEY.spaceIcons, { ...shared(KEY.spaceIcons), ...fix });
}

/** For as long as `cx`'s view lives. The second look puts right what T3's mods found while starting. */
export function keepIconsFresh(cx) {
  cx.timer.after(0, refreshIcons);
  cx.timer.after(2000, refreshIcons);
  cx.timer.every(30000, refreshIcons);
}

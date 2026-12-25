// A project's icon as its own .herdr.json names it: { "icon": "brand/logo.svg" }, the path relative to that file.
import { exec, readTextFile } from "herdr";

// Each folder's project top, as project.js has it, and the folders from it up to there with a .herdr.json, nearest first, a line
// each, as ./apps/admin; NUL-separated, one command for them all. Real paths, as git prints them: a folder may come through a symlink.
const CONFIG_SCAN = `for d; do p=$(cd "$d" 2>/dev/null && pwd -P)
  top=$(cd "$d" 2>/dev/null && git --no-optional-locks -c core.fsmonitor=false rev-parse --show-toplevel 2>/dev/null); [ -n "$top" ] || top=$p
  printf '%s\\0' "$top"
  while [ -n "$top" ]; do case $p/ in "$top"/*) ;; *) break;; esac
    [ -f "$p/.herdr.json" ] && printf '.%s\\n' "\${p#"$top"}"; p=\${p%/*}; done
  printf '\\0'; done`;

/**
 * The icon a .herdr.json in `dir` names, relative to the project's top. null: one that can't be used (outside the project, or
 * no image an icon here can be); undefined: it names none.
 * @param {string} dir @param {string | null} text
 */
export function readIconPath(dir, text) {
  let icon;
  try { icon = JSON.parse(text)?.icon; } catch { return undefined; }
  if (typeof icon !== "string") return undefined;
  if (icon.startsWith("/") || !/\.(svg|png|ico|jpe?g|webp|gif)$/i.test(icon)) return null;
  const path = [];
  for (const part of `${dir}/${icon}`.split("/")) {
    if (part === "" || part === ".") continue;
    if (part !== "..") path.push(part);
    else if (!path.pop()) return null;
  }
  return path.join("/");
}

/**
 * project.js's lookUpAll, `.herdr.json` first: the nearest that names an icon decides. Folders without one, or whose file can't
 * be had, go on to `rest`, T3's lookup. `take` copies a file in and gives its place, project.js's finishLook.
 * @param {string | null} on @param {string[]} dirs
 */
export async function lookUpConfigured(on, dirs, take, rest) {
  const out = (await exec("sh", ["-c", CONFIG_SCAN, "sh", ...dirs], { on })).stdout.split("\0");
  const own = await Promise.all(dirs.map(async (_dir, i) => {
    const top = out[2 * i];
    for (const dir of (out[2 * i + 1] ?? "").split("\n").filter(Boolean)) {
      // It throws for a file that isn't text, which would take the whole batch's icons with it.
      const icon = readIconPath(dir, await readTextFile(`${top}/${dir}/.herdr.json`, { on }).catch(() => null));
      if (icon !== undefined) return icon && take(on, top, icon, null).catch(() => null);
    }
    return null;
  }));
  const left = dirs.filter((_dir, i) => !own[i]), theirs = left.length ? await rest(on, left) : [];
  return own.map((icon) => icon || theirs.shift());
}

/** What our copies found, by project.js's iconKey: T3's mods write their own answers over the shared ones (icon-share.js). */
export const foundIcons = () => (/** @type {any} */ (globalThis).rushiIcons ??= new Map());

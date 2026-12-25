// A project's icon as its own .herdr.json names it: { "icon": "brand/logo.svg" }, the path relative to that file.

// After ICON_SCAN (project.js) has folder $d and its project's $top: the folders from $d up to there with a .herdr.json, nearest
// first, a line each, as ./apps/admin. Real paths, as git prints them: $d may come through a symlink.
export const CONFIG_SCAN = `r=$(cd "$top" 2>/dev/null && pwd -P); p=$(cd "$d" 2>/dev/null && pwd -P)
  while [ -n "$r" ]; do case $p/ in "$r"/*) ;; *) break;; esac
    [ -f "$p/.herdr.json" ] && printf '.%s\\n' "\${p#"$r"}"; p=\${p%/*}; done`;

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

/** The nearest .herdr.json that names an icon decides, even when its file is gone: null leaves it to T3's lookup. */
export async function configuredIcon(dirs, read, first) {
  for (const dir of dirs) {
    const icon = readIconPath(dir, await read(`${dir}/.herdr.json`));
    if (icon !== undefined) return icon && first([icon]);
  }
  return null;
}

/** What our copies found, by project.js's iconKey: T3's mods write their own answers over the shared ones (icon-share.js). */
export const foundIcons = () => (/** @type {any} */ (globalThis).rushiIcons ??= new Map());

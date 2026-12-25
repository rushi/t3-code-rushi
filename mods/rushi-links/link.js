// A Cmd-clicked file path in a terminal, read in the space panel's Files. `pass` leaves it to Herdr's usual opener.
import { spaces, home, run, exec } from "herdr";
import { openFile, panelState } from "./panel.js";
import { spaceFolder } from "./terminal-context.js";
import { filesRoot } from "./model.js";

const BINARY = /\.(pdf|zip|gz|tgz|tar|bz2|xz|7z|rar|dmg|pkg|exe|bin|so|dylib|o|class|jar|wasm|mp3|wav|flac|mp4|mov|mkv|avi|webm|heic|avif|bmp|tiff?|psd|ico|icns|ttf|otf|woff2?|sqlite|db|docx?|xlsx?|pptx?)$/i;
// The path of a file, its `.` and `..` gone. Through exec: a handler's own `fs` reads under home only.
const FIND = 'cd "${1%/*}/" && [ -f "${1##*/}" ] && printf %s "${PWD%/}/${1##*/}"';

const findFile = async (path) => {
  const found = await exec("sh", ["-c", FIND, "links", path]);
  return found.code === 0 ? found.stdout : undefined;
};

/** @param {import("herdr").LinkClick} click */
export async function handleLink({ link, source }) {
  const space = spaces().find((s) => s.active);
  if (link.kind !== "file" || !link.path || !space || space.id !== source.space || BINARY.test(link.path)) return "pass";

  // Herdr adds a link handler to other layouts too: only T3's panel has tabs to open a file in.
  const panel = panelState(space.id);
  if (!panel.owns || !panel.pages.includes("files")) return "pass";

  // Only where T3's rule gives the space's own folder is Files' root certain: elsewhere it may keep one only it knows.
  const { folder } = space;
  if (!folder || folder === home() || filesRoot(space, null, spaceFolder(space), home()) !== folder) return "pass";

  const prefix = `${folder.replace(/\/+$/, "")}/`;
  const found = await findFile(link.path);
  if (!found?.startsWith(prefix)) return "pass";

  const file = found.slice(prefix.length);
  openFile(file);
  // A Files copy whose root has moved drops its file tabs when it next looks, this one too: asked directly, it keeps it.
  run(`t3-files.open:${file}`);
  return "handled";
}

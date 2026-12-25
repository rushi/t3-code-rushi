// How the two sidebar lists look: the layout's own options (layouts/t3-code-rushi.json), set in Herdr's Settings › Look.
import { layoutOptions } from "herdr";

// font: null, the interface font. spins: a working mark turns.
export function sidebarLook() {
  const { sidebar_font: font = "Avenir Next Condensed", sidebar_font_size: size, working_mark: mark, folder_click: click } =
    /** @type {Record<string, string>} choices all, no switch */ (layoutOptions());
  return { font: font === "interface" ? null : font, size: Number(size) || 14, spins: mark !== "dashed", foldOnClick: click === "fold" };
}

/** A session's title. @param {any} el @param {{ font: string | null, size: number }} look */
export const styleTitle = (el, look) => el.text_size(look.size).when(Boolean(look.font), (e) => e.font_family(look.font));

// The headings over the list's groups: a project's folder, Pinned, a priority. A label, so a click meant for a session under it
// does nothing here; its arrow is the button. The layout option folder_click gives the whole heading T3's click back.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { button, radiusOf } from "./button.js";
import { stop } from "./focus.js";
import { openMenu } from "./menu.js";
import { foldArrow } from "./motion.js";
import { STATUS_WORD } from "./status-mark.js";
import { glow, tip } from "./tip.js";

export const HEAD = 32;
// How far a folder's sessions stand in: enough to read as under it, with the width left to their titles.
export const INDENT = 8;

/**
 * `ghost`: drawn for its leaving, without handlers or ids. `mark`: a folder's icon. `count`: shown when there is one.
 * `worst`: the most urgent state among what a folded group hides.
 * @param {any} view @param {any} t @param {any} g
 * @param {{ open: boolean, ghost?: boolean, mark?: any, count?: number, worst?: string | null }} o
 */
export function groupHeading(view, t, g, { open, ghost = false, mark = null, count = 0, worst = null }) {
  const id = `chevron-${g.id}`, label = `${open ? "Collapse" : "Expand"} ${g.label}`;
  // Idle starts folded.
  const fold = (cx) => view.toggleFold(g.id, cx, g.id === "sec-1");
  const arrow = foldArrow("rushi-agents", ghost ? null : `arrow-${g.id}`, open, 12, !ghost && view.hot === id ? t.foreground : t.dim);
  const chevron = () => tip(view, t, id, label, stop(view, t, id, button(t, id, { size: "sm", surface: "row", label }).child(arrow)
    .on_hover(glow(view, id))
    .on_click((_e, cx) => { cx.stop_propagation(); fold(cx); }), radiusOf("sm")));
  const base = h_flex()
    .px(8)
    .h(HEAD)
    .flex_none()
    .gap(10)
    .items_center()
    .rounded(8)
    .text_size(12)
    .font_medium()
    .text_color(t.dim)
    .when(Boolean(mark), (el) => el.child(mark))
    .child(div().flex_1().min_w(0).truncate().child(g.label))
    .when(Boolean(worst), (el) => el.child(div().size(6).flex_none().rounded_full().bg(t[worst]).role("status").accessibility_label(STATUS_WORD[worst])))
    .when(count > 0, (el) => el.child(div().flex_none().font_normal().child(String(count))))
    // -8: the arrow's middle stays under the middle of the button over the list.
    .child(h_flex().w(28).h(28).mr(-8).flex_none().items_center().justify_center().child(ghost ? arrow : chevron()));
  if (ghost) return base;
  return base.id(g.id)
    .when(view.look.foldOnClick, (el) => el.hover((s) => s.bg(t.hover)).active((s) => s.bg(t.selected)).on_click((_e, cx) => fold(cx)))
    .when(Boolean(g.space), (el) => el.on_mouse_down("right", (_e, cx) => openMenu(view, "space", { id: g.space }, cx)));
}

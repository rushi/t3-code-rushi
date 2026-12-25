// The marks at a row's end, at the size Herdr's own agents list draws them.
import { div, svg } from "gpui-kit";

/** null: status-mark.js's own, T3's still circle among them. @param {{ spins: boolean }} look */
export function rowMark(t, status, look) {
  if (status === "working") return look.spins ? svg("mods/rushi-agents/icons/spinner.svg").size(12).flex_none().text_color(t.working).spin(900) : null;
  if (status === "idle") return div().size(7).flex_none().rounded_full().border(1.5).border_color(t.idle ?? t.dim);
  return status === "done" ? div().size(7).flex_none().rounded_full().bg(t.done) : null;
}

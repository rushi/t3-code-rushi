# T3 visual baseline

The layout's radii, margins, sizes and font sizes are unified to T3 Code. This doc is the lookup table for that work. **T3 source takes priority over this table**: `apps/web/src` of `pingdotgg/t3code`, commit `337c5858` (2026-11-05). A local copy is at `/private/tmp/t3code-terminal-research`. If it is missing, clone this commit again.

This doc holds only the rules and tokens shared by the whole layout. Sizes and details that belong to one screen only (panel tabs, the details popup, Files, Review, wallpaper…) are in the matching file under [specs](specs/).

## Rules

1. Every value can be traced to one T3 component. When there is no direct match, use the component with the closest purpose, and write one sentence in a code comment saying why.
2. One purpose has only one value across the whole layout. Three identical copies are fine. Do not create a new shared constants file.
3. What the host cannot do (the Herdr popup shell, glass effects, zoom animations) is recorded in "Not possible" below. Do not write an emulation layer.
4. Unify visuals only. Do not change behavior, colors (the theme decides them) or the items in "Differs on purpose" below. The exception is the hover and on fills of buttons and tabs: they take a fixed ratio of `foreground` (see "Buttons"), not the theme's `hover`/`selected`, so light and dark themes have the same strength. T3's `destructive` maps to `ansi1`, not to Herdr's `destructive` (which is `blocked`, amber in some themes). It is used only as a text color, never to fill a block (see "Differs on purpose").

Conversion: in T3, `1rem = 16px` and `spacing(1) = 4px`. Herdr's logical px map to these one to one. Where there is an `sm:` variant, take the `sm:` value. That is the desktop size.

### Design principles

Check every rewrite of a block against these nine:

- **P1 One edge per column**: in two rows stacked in the same column, the first icon or text uses the same left edge, and the last control uses the same right edge. Align to the content edge of that column, not the window edge. Measure from a screenshot, error ≤1px.
- **P2 Matching centers**: elements in the same bar have the same vertical center (20 in a 40px bar). Icons are centered in the button box. Buttons in one group have the same size.
- **P3 4 within a group, 8 between groups**: adjacent buttons in the same group are spaced 4, from `GROUP_GAP` in `shared/button.js` (the `gap-1` of T3 `PanelLayoutControls` and `DiffPanel`). Each button's hover and on fill is its own complete rounded square. The space is 8 between groups, and between buttons and text or input fields. Only things that really are one control touch: split buttons (`split()`, including ▶|⌄ of Actions) and segmented toggles. Window buttons (minimize, maximize, close) touch as the system does. The sidebar header follows the T3 sidebar header: the button groups touch in the Inbox top row and the two Lists title rows, and there is 4 between the Search field and the button group in the top row. The whole layout has only one in-group spacing: the `gap-0.5` of ‹ › in the T3 panel header and the `gap-2` of the file header both become 4. For the brand bar see [sidebar](specs/sidebar.md#brand-bar).
- **P4 One set of strokes**: UI icons use the Lucide 24 grid with a 1.75px stroke, so icons side by side have similar visual weight. `scripts/check.sh` blocks other strokes (except Pierre icons and the Windows window buttons). Borrowed Herdr `workspace-chrome` icons are checked too (it reads the copy shipped with Herdr), and a borrowed path assembled at runtime fails outright. Herdr's own icons are 2px. To use one, put a 1.75 copy in the mod's own `icons/`. Icons that shared modules need (the `›` of `menu-row.js`, the folder of `project.js`, the working ring of `status-mark.js`, the loading arc of `panel-states.js`) live in `shared/icons/ui/`, and `scripts/sync.sh` copies them to the mods that use them.
- **P5 No self-evident or repeated words**: a tooltip adds only what the control cannot say itself (action name, key, truncated full text, reason for being disabled). Descriptive text does not repeat what the label already says.
- **P6 One way to build a button that opens an overlay**: follow the sidebar's Filter by space and use `shared/trigger.js`. The tooltip is the layout's own card and may have a second line of description. While the overlay is open the tooltip is hidden and the button stays on. Clicking again closes it. See "Buttons" below.
- **P7 Quiet at rest, color only expresses state**: ghost buttons and the split in the details card (`row`) have no fill and no divider at rest. The split on a bar (`xs`) is outline like the T3 header: at rest it has only the border and the middle line, no fill. Buttons on the same bar use the same hover surface and on surface. `accent` is not used as a button fill.
- **P8 T3 first, deviations written down**: every value can be traced to a T3 component. Differences that span screens go in "Differs on purpose". Those that belong to one screen go in its spec.
- **P9 Hierarchy runs top down**: in cards and overlays, put the title or content first, then the controls, and the explanation last.

### Alignment

- **R1 End alignment**: for the rightmost button of each top bar, the right edge of its box aligns with the rightmost control of the row directly below. In the sidebar both rows are 8 from the sidebar edge. The work column aligns with the end of the pane header (12 from the window edge). The panel column aligns with the page header: the panel has no card, the panel header and the page are one `chrome` surface, and content is 12 from the column edge (the panel header gets this from the layout's padding, and each row inside a page leaves it itself), so the toggle is also 12 from the window edge and does not move when the panel opens or closes. The same applies on the left: the box of the first tab in the panel header and the box of the page header breadcrumb are both 12 from the column edge. Every row inside a panel page follows this edge: the box of the first and last control (a ghost with no fill at rest also counts by its box, the same as an unselected tab), or unboxed text, is at 12 within its column. A button at the start of a row that has text and no fill at rest also has its box at 12, uses the standard left and right padding of that button size, and its hover fill aligns with the left edge of the box of the first panel header tab. The text of the first level of the Files breadcrumb and the text of the Review scope button sit at the same spot, so the first character does not move when switching pages (for values see [Files](specs/files.md#file-header) and [Review](specs/review.md#toolbar)) (for the navigation column, measure from the inside of the left border line). Review: top bar, group tab row, diff file header, hunk row, file comment, line comment card, group description, navigation column header and tree rows. Files: file header, tree header, tree rows, Markdown preview. The right-aligned code line number column (the Review diff and the host `Editor` of Files) is a gutter column and does not count.
- **R2 Same size within a column**: two rows aligned one above the other use buttons of the same size, and so does one group.
- **R3 Content right edge**: sidebar cards, slim rows, and the Spaces/Agents rows of Lists (including sub-agent rows and tree lines) have 8 horizontal padding. The right edge of the status text and the program icon lands on the right edge of the button icon, and the left edge is on the same line as the Search icon and the bottom bar gear.
- **R4 Submenus hang beside the row**: a submenu sits against the right edge of the row that opened it, and its first row is at the same height as that row (following the alignOffset of T3 `MenuSubPopup`, the submenu top is 5 above the row top, which cancels its border and padding). If it fits on the right, put it on the right. If it fits only on the left, flip it to the left, with its right edge against the left edge of the row. If it fits on neither side, put it on the side with more space and narrow it to that side's width. In every case it does not cover that row. Native popups and submenus inside the Review page both use `subPlace` from `shared/submenu.js` for positioning (inside a page, leave 8 at each end of the panel). Vertically it moves only to stay inside the window or panel.

## Radii

| T3 | px | Use |
| --- | --- | --- |
| `rounded-sm` | 4 | Menu and combobox rows, buttons of 20px and smaller, the × of tabs, badges, keycaps |
| `rounded-md` | 6 | tooltip, compact input fields, 28px high small buttons |
| `rounded-lg`, `--control-radius` | 8 | Menu, popover, combobox and select panels, input fields, default buttons |
| `rounded-2xl` | 16 | Dialogs, command palette |

## Components

| Component | T3 file | Values |
| --- | --- | --- |
| Menu panel | `ui/menu.tsx` | Padding 4, radius 8, large shadow |
| Menu position | `sideOffset` of `ui/menu.tsx`, `align` in various places | 4 below the button. Aligns to the button edge on the window side: a button on the right aligns its right edge (`align="end"`), one on the left aligns its left edge (`start`). The position comes from the button's `e.bounds` at press time. With no press (assistive technology), use the app default, at the pointer. Context menus open at the pointer, the command palette is centered at the top |
| Menu row | `ui/menu.tsx` | Min height 28, 8 horizontal and 4 vertical, gap 8, font size 14, radius 4. Icon 16 muted, inset 2 on each side. Submenu arrow 16 muted 80%, inset 2 on the right. Row-end hint 12 medium dim. Divider 1, 8 horizontal, 4 vertical. Drawn uniformly by `shared/menu-row.js`, see "Menu row" below |
| Menu search field | `ui/menu.tsx` | Outer 8 horizontal, 6 top, 4 bottom. Input height 26, 6 below, then a 1px underline, icon 16, text starts at 20 |
| Combobox search field | `ui/combobox.tsx` | Outer 12 horizontal, 10 top. The rest is the same as the menu search field |
| Combobox row | `ui/combobox.tsx` | See source, 8 horizontal and 4 vertical, radius 4 |
| Tooltip | `ui/tooltip.tsx` | 8 horizontal and 4 vertical, font size 12, radius 6, max width 320. Usually above the control, below for controls on a 40px top bar. The card is drawn by `tipCard` of `shared/tip.js`, and `named()` of `measured-text.js` uses it too |
| Popover | `ui/popover.tsx` | Radius 8. default 16 vertical and 16 horizontal, compact 8 vertical and 12 horizontal |
| Input field | `ui/input.tsx` | Default height 30, 11 horizontal, radius 8. sm height 26, 9 horizontal. compact height 28, 9 horizontal, font size 12, radius 6 |
| Select | `ui/select.tsx` | A button of the same size. Panel padding 4, radius 8. Arrow 14 |
| Button | `ui/button.tsx` | Default height 32. sm height 28. xs height 24, font size 12, icon 14 |
| Icon button | `ui/button.tsx` | 32, 28, 24 (icon 14), 20 (radius 4, icon 12), 16 (icon 12) |
| Keycap | `ui/kbd.tsx` | Height 20, min width 20, 4 horizontal, font size 12 medium, radius 4. `foreground` 7% fill, 75% text. One kind for the whole layout, `shared/palette.js` `keycap` |
| Badge | `ui/badge.tsx` | See source, radius 4 |
| Dialog | `ui/dialog.tsx`, `dialog-styles.ts` | Max width 512, radius 16. Header padding 24, gap 8. Title 20 semibold. Body 24. Footer 24 horizontal and 16 vertical. Has a top border by default, the `bare` variant does not (the Actions editor uses it) |
| Confirm box | `ui/alert-dialog.tsx` | Same as dialog |
| Command palette | `ui/command.tsx`, `CommandPalette*.tsx` | Max width 576, max height 420, radius 16. Search 6 vertical. Footer 10 vertical, top border |
| Tab close | `ui/panel-tab-close-button.tsx` | 16, radius 4, icon 12 |
| Title bar button | `index.css`, `SidebarTrigger` of `ui/sidebar.tsx` | 28, gap 12, icon 16 |
| Sidebar | `Sidebar*.tsx`, `ui/sidebar.tsx` | See source. [specs](specs/) records measured values, but the source still takes priority |

## Buttons

All buttons are drawn with `button()` from `shared/button.js`, matched against T3 `ui/button.tsx`. Colors come only from this table. `accent` is not used as a button fill (it is the color of the focus ring and emphasized text), and `accent_foreground` is paired only with non-button elements on an `accent` fill (checked by `check.sh`).

| variant | T3 | Rest | Hover | on (pressed, overlay open) |
| --- | --- | --- | --- | --- |
| `primary` | `default` | `solid` fill and border, `solid_foreground` text | Opacity 0.9 | none |
| `outline` | `outline` | `raised` fill, `input` border, `foreground` text | Opacity 0.9 | none |
| `danger` | `destructive-outline` | Same as outline, text `ansi1` | Opacity 0.9 | none |
| `ghost` | `ghost-muted` | No fill and no border, `dim` text. `foreground` when `hot` | Fill see below | Fill see below, text `foreground` |
| `plain` | `ghost` | No fill and no border, `foreground` text (text actions in a toolbar, such as Analyze and Retry in Review) | Fill see below | Fill see below |

- The fill of ghost and plain follows the surface it sits on (`surface`) and takes a fixed ratio of `foreground`. Light and dark themes both use this ratio: on `chrome`, hover 4% and on 7% (the `accent` of T3 dark and the `input/64` of a pressed Toggle. The theme's `hover`/`selected` are not used, because in themes such as maple-dark they are a solid block of color). Tabs in the terminal tab bar and the panel header are the same, current tab 7%, hover 4%. On `card` (`background` cards, `popover`, dialogs), hover 7% and on 12%. `row` (controls in sidebar rows and cards, T3 row controls) has no fill and only brightens. `tab` (the × of tabs) hovers `raised`, following the `bg-muted` of T3 tab close.
- Disabled: whole-element opacity 0.64 (T3 `disabled:opacity-64`), no change of fill or text color, no hover, no response to clicks. A disabled toggle does not count as pressed and draws no on fill.
- Focus: the 2px `accent` inner ring of `stop()`, with the radius from `radiusOf(size)`.
- Pointer (whole layout): ghost buttons, `trigger()` and segmented toggles show the arrow on hover, which is what happens when `button()` is not passed `act`, and with `ghostButton()`. Solid-fill buttons (primary, outline, danger), menu rows, the two halves of a split and list rows show the hand: `button()` is passed `act`, or the caller adds `cursor_pointer()`. A draggable picture (wallpaper framing) uses `cursor_grab()`.
- Buttons that open an overlay or menu always use `trigger()` from `shared/trigger.js` (P6): it draws the button, the tooltip card and the focus stop. While the overlay is open the button is on and the tooltip is hidden. When this press has just closed the overlay, the click does not open it again. Whether it is open, and whether it was just closed, are both judged by the timestamp key that the overlay's `close()` writes (for key names see [storage.md](storage.md)). Trigger spots that are not buttons (the arrow half of a split, detail rows, titles, the breadcrumb ›) use `opener()` from the same file to get the same press and click, and draw the on state themselves.
- svg does not take hover styles, so the text color change of a ghost relies on the caller passing `hot` (`view.hot === id`). Ghost icon buttons on cards always use `ghostButton()` from the same file (default `card` surface, `chrome` on a 40px top bar): it wires up hover, press that does not propagate, and click. The caller only adds `stop()` and `tip()`.
- Elements that are not buttons but light up the ghost way (tabs, detail rows, Review group tabs, the breadcrumb ›) take their fill from `tint(t, surface, on)`, exported by the same file.
- Taking a ratio of a theme color (hover fill, faint fill, focus ring, badge fill) always goes through `alpha(color, "12")` of `shared/color.js`: a theme color can be `#rgb`, `#rrggbb` or `#rrggbbaa` with transparency, and the last is multiplied by the ratio on top of its own transparency. Appending two digits directly produces a 5-digit or 10-digit color that the host does not accept. `scripts/check.sh` blocks direct concatenation.
- Sizes: `default` 32, `sm` 28, `compact` 28 (font 12, radius 6), `xs` 24, `micro` 20 (font 11, radius 4), `tiny` 16 (radius 4). With only an icon they are square, with icons 16/16/14/14/12/12. `sm` buttons in subtitle bars (the Files file header, the Review top bar) pass `iconSize: 14`, following the `size-3.5` of the T3 file and diff toolbars. The panel header and other 40 bars stay at 16.

Split controls (primary plus secondary of T3 OpenInPicker, ProjectScriptsControl and ThreadDetailsControl) always use `split()` from the same file. Mods do not draw borders themselves. T3 draws them two ways depending on where they are, and `size` picks one of two:

- `xs`: on a bar (T3 header, the xs button group with `variant="outline"`). Height 24, one `input` border around it and one full-height `input` middle line, present at rest, with no fill (T3's `input/32` fill reads as a button block on chrome, so the layout does not draw it: the fill would look like a selected tab). The half under the pointer gets its own `surface` hover fill, and while the menu is open the arrow half gets the on fill. The main half is 25 wide with only an icon (including the left border). With text, pass `wide`: 5 left, 7 right, gap 4 (the `px-[7px]` of T3 xs plus the `-mx-0.5` of the svg). The arrow half is 24 wide (including the right border), arrow 16. When the whole control is disabled, the border also drops to 0.64. Used for Open in on the Files file header and ▶|⌄ on the Actions bar (see [Files](specs/files.md#open-in)).
- `row`: in the details card (T3 `isPanel`, `variant="ghost"`). One ghost group, where the fill and middle line belong to the whole group, see [Details](specs/details.md#splits).

These do not go through `button()`: list rows, menu rows (`shared/menu-row.js`, see below), tabs, segmented toggles (ToggleGroup), calendar cells, the trigger box of a select, the built-in stepper of an input field (the − + of `NumberInput`), inline links (Undo, underlined on hover), the text actions at the bottom of the command palette (brighten only), hover controls on Inbox cards and rows (T3 row controls, no fill), the Update pill, and Home on the brand bar.

## Menu row

The rows of all popup menus use `menuRow()` from `shared/menu-row.js`, following MenuItem of T3 `ui/menu.tsx`:

- On open: menus and submenus opened with the keyboard (Enter/Space on a button, →, a shortcut) light the first row. Those opened with the pointer light nothing until the first arrow key press or the pointer rests on a row. `shared/list.js` provides this uniformly: in-page menus take `openLit(keys)` on open. For native popups the opener puts `litProp(keys)` in props (`openPopup`/`openBeside` of `popup-menu.js` accept a `keys` argument and put it there), and the popup takes `propsLit()` at startup. When `onOpen(b)` of a button's `opener`/`trigger` has no press coordinates (`b` is empty), it was opened by key, so pass `!b`. Commands and shortcuts pass `true`. Right-click passes `false`. Pickers with a search field (Go to, New, the Review bar menu, the base selector) follow their own first-item rules and are not covered here.
- Use the `selected` fill only when the pointer is on the row or it is selected by keyboard. It goes out when the pointer leaves, and a late leave from the host does not put out the next row the pointer has already entered (`litOnHover` of `shared/list.js`). While a submenu is open (`open`) the parent row stays lit.
- Disabled: whole-row opacity 0.64 (`DISABLED`), does not light up, does not respond to clicks. `hint` explains the reason with `tip()`, not with the host's `.tooltip()`.
- Row-end hints use `menuHint`, dividers use `menuRule`. Keys use `menuKeys` of `list.js`, scrolling uses `scrollList`, submenus use `popup-menu.js`/`submenu.js`, and each menu wires these up itself. When `label` is not text (an element), the caller sets `accessibility_label` itself. Where the role is not a button (the `list_box_option` options of the Select on the settings page, the `radio_button` of base), the caller overrides it.
- Inline close is the only exception, and only in the breadcrumb's space menu: on a row that can be closed, while lit by the pointer, `trail` turns into a `micro` ghost `×` (`ghostButton`, `x.svg`). A row lit by keyboard keeps its original mark. Pressing it goes through the `t3-tabs.close-pane` confirmation, the menu stays open and the list updates, so several can be closed in a row. T3 menus have no such control, and other menus do not copy it.
- The sub-agent list also uses `menuRow`: each level indents 16, done with a spacer of `16 × level − 8` in `lead` (plus the row's gap of 8), and status goes in `trail`. The base and Commits lists of Review, the language/agent/model submenus of the Review settings, and the options of the Select on the settings page also use `menuRow`: they go out as soon as the pointer leaves, consistent with the other menus.

## Program marks

Program marks use Herdr's official assets directly. Each component keeps the icon slot size of T3, and `programIcon` of `shared/program.js` draws them uniformly. The canvas, internal whitespace, aspect ratio and colors of the assets are maintained by Herdr, and the layout updates with the official assets. Custom icons provided by mods are also drawn on their original canvas.

## Differs on purpose

Kept on purpose, do not change back to T3:

- A terminal tab in Lists with a very short name has a minimum of 96px, and keeps a 16 slot at the end for the status mark. The slot stays even with no status, so the width does not change with status. On hover the × covers the left-end icon as in T3, and the status mark is not covered. Tool tabs on the right of Inbox show no status, keep no end slot, shrink to their content and have no minimum width. The tabs of both tab bars are drawn by `shared/tab.js`.
- The action button of a confirm box follows the Delete of the Actions editor: `raised` fill, `ansi1` text, and it names the action. The footer is bare. T3's solid red button becomes a pink block in light-toned themes and does not match the rest of the layout.
- After collapsing the agent in view, go back to Home, not to the next card.
- `cmd-]` also walks collapsed groups under Lists.
- Structures that T3 does not have, such as the tab bar height and the work column frame, and the diff content area of Review.
- Sidebar cards and slim rows have 8 horizontal padding, T3 has 10 (R3).
- The pointer does not change on hover over ghost buttons and segmented toggles, while T3's `Button` is always `cursor-pointer`: for the rule see the pointer item in "Buttons".
- The content areas of Files and Review (the part left of the navigation column) are always `background`, and the navigation column and page header are the panel's `chrome`: T3 uses `--code-background` only for code and diff, and puts Markdown preview and images on `bg-background`. The layout puts Markdown and images of Files on `background` too, so the boundary between the content area and the tree does not change when the file type changes.
- Edges in panel pages are always 12 (R1): tree rows do not take Pierre's 16, the Markdown preview does not take T3's `px-6`, and the Review file header does not take T3's left 8.
- The file tree has no collapse arrow: the open and closed states of the directory icon already show expansion, and adding a chevron would say the same thing twice. T3's Pierre tree uses a chevron. The two trees of Files and Review are the same kind of row.
- 1 between Spaces rows, while T3 has 8 between folders: with many spaces, that takes too much height.
- A sub-agent's Failed uses a `!` badge on a 15% fill of `ansi1`, the same shape as Needs you with only the color changed: the two share one mark (`shared/status-mark.js`), and a 12px fill does not become a pink block.
- The loading mark is the `LoaderCircleIcon` of T3 `ui/spinner.tsx`, drawn static: T3 spins it only while it is visible, the host has no such switch, and a spinning svg makes the whole window repaint every frame. The working `CircleDashedIcon` is already static in T3.

## Not possible

- Glass effects (background blur) and popup zoom animations.
- Letter spacing (`tracking-widest`): the kit has no letter spacing API.
- The command palette's background scrim: New and Go to are popups, and as dialogs they could not be fixed at the top. The top `offset` of 96 approximates T3's `10vh`, because the host accepts only fixed values.
- Herdr's own `space.close` confirm box and worktree dialog: their values are hardcoded and mods cannot reach them.
- Centering the content of a number box: `NumberInput` does not accept it.
- The host decides the size of the vertical scrollbar.

Shell radius is possible: with `frame: "none"` the mod draws it itself. This is already used for New, Go to, the Actions editor, the confirm box and Custom snooze, all with radius 16. The host shell of menu-type overlays is already close to 8, so there is no need to draw it.

The confirm box lives in `actions: "confirm"` of `t3-actions`, because the radius of the host `confirm` cannot be changed. The separately released Inbox has no `t3-actions` and falls back to the host `confirm`.

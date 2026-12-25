# T3 Code (Rushi)

A layout for [Herdr App](https://herdr.dev), made from [herdr-t3](https://github.com/JinJieBeWater/herdr-t3). It sits beside herdr-t3, so you can switch between the two at any time.

## Install

Needs herdr-t3 with its Review extra already installed, plus `jq` and `rsync`.

```sh
scripts/install.sh
```

Then pick **T3 Code (Rushi)** in Settings › Look. `cmd-alt-l` flips between this layout and herdr-t3.

The installer adds three mods, one layout and its keys. It saves your `keys.json` first and leaves herdr-t3's and Review's files alone. Pins and settled agents are shared by both layouts.

Installing again keeps the shortcuts you changed or removed for this layout. To get the standard ones back, delete `layout:t3-code-rushi` from `keys.json` and install again. Change the layout itself in this repository: an edit made to the installed copy is moved to a `.bak-` file beside it.

## What differs from herdr-t3

- The sidebar opens on Lists (Spaces and Agents), not the Inbox. `cmd-shift-l` switches between them.
- In Lists, a folder is a small label with its sessions indented under it. Clicking its name does nothing; its arrow folds it.
- Cmd-clicking a file path in a terminal opens it in the Files panel: a path with a folder in it, such as `docs/x.md` or `./README.md`. It works while the terminal is inside the space's own folder, so not in a space started in `~`. Binaries and files outside that folder open as before. Herdr also adds this handler to your other layouts; it only acts in one whose Files panel is T3's.
- A session at work shows a spinner, and session titles use a narrower font.
- Renaming a tab that holds several sessions shows on each of them, as `tab name · session title`.

Font, size, spinner and folder clicks are options in Settings › Look.

## Project icons

A project's icon is found as herdr-t3 finds it: `favicon.svg`, `public/favicon.png`, `app/icon.svg`, a page's `<link rel="icon">` and so on. To choose it yourself, put a `.herdr.json` in the project:

```json
{ "icon": "brand/logo.svg" }
```

The path is relative to that file and must stay inside the project. It can be an svg, png, ico, jpg, webp or gif. In a monorepo each folder can have its own; the nearest one up to the repository's top counts. A change shows within about a minute.

## Credits and license

Most of this is herdr-t3's code, Apache-2.0, by JinJieBeWater, with changes: two of its mods are renamed and modified, and its layout names them. The exact version is in the latest commit on the `vendor/herdr-t3` branch. herdr-t3 credits Herdr App, T3 Code, Lucide and others in [its README](https://github.com/JinJieBeWater/herdr-t3#credits-and-license). See [LICENSE](LICENSE).

The sidebar font, [Inter Tight](https://github.com/rsms/inter-tight) in `mods/rushi-agents/fonts/`, is under the SIL Open Font License, with its license beside it.

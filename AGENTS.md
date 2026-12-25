# T3 Code (Rushi)

A Herdr App layout made from [herdr-t3](https://github.com/JinJieBeWater/herdr-t3). It runs beside herdr-t3 and uses T3's installed mods, except its two sidebar lists, which are our own copies: `rushi-agents` (Lists) and `rushi-inbox` (Inbox). `rushi-links` is ours: it opens a Cmd-clicked file in Files.

T3's working rules and code style apply here: @docs/internals/t3-rules.md

## Which rule wins

1. This file.
2. `docs/internals/t3-rules.md`.
3. Your personal global rules, wherever the first two say nothing: `trash` for deleting, no AI attribution in commits, no em-dashes in new prose.

What differs from T3's rules:

- A working mark may spin. T3 keeps it still; here the person chose motion, and the layout option `working_mark` turns it off.
- These don't exist here: changelogs, translations, recipes, `docs/user/`, the standalone repositories, `scripts/sync.sh` and the demo window.
- A shared module is one file in `shared/`. `scripts/build.sh` puts it into `.build/mods/`, so no mod folder holds a copy.
- Everything is in English. T3 writes `GLOSSARY.md` and `layout-implementation.md`, `storage.md` and `t3-tokens.md` in `docs/internals/` in Chinese; ours are translations, kept on `main`. `tests/check-english.cjs` fails on Chinese anywhere but in test data.
- Those and the specs describe T3. Where our two lists differ, the code is the truth.

## Where code goes

Everything on the `vendor/herdr-t3` branch is T3's. What we changed in it is `git diff vendor/herdr-t3 -- mods shared layouts`, and the smaller that diff, the easier T3's next version merges:

- Put our logic in files of our own. A T3 file gets an import and a call.
- Hook in front of or behind a T3 function, not in its middle: `lookUpConfigured` runs before T3's `lookUpAll` instead of inside it, as T3 edits the inside.
- Don't reformat, reorder, rename or tidy anything in a T3 file.
- When ours replaces a T3 function, delete T3's. A later change to it then conflicts instead of passing unseen.
- Keep the layout's node ids and the shared keys in `shared/store.js`, `t3-agents.rows` and `t3-inbox.rows` included. T3's mods and Review read them.
- Copying another T3 mod: add its name to `import-t3.sh` (the loop and `rename`), `install.sh` and `tests/check-layout.cjs`. Avoid `t3-files` and `t3-actions`: Review calls them by name.
- Never edit `.build/`, and never commit to `vendor/herdr-t3` by hand.

## Commands

- `scripts/check.sh`: every check. It ends with `all checks passed`.
- `scripts/install.sh`: puts the layout into `~/.config/herdr-app` (or `HERDR_APP_HOME`). It never writes T3's or Review's files.

The person's Herdr is live: read its state, never drive, restart or stop it. They switch layouts themselves.

## Taking a new version of herdr-t3

1. In a herdr-t3 checkout: `git pull`, then its own `scripts/update.sh`, so the installed T3 is the same version.
2. `scripts/import-t3.sh <herdr-t3 checkout>`. It lists the Chinese docs T3 changed: carry each change over to our translation. If it stops at a section name it doesn't know, add the name to `scripts/english.pl`.
3. `git merge vendor/herdr-t3`
4. A conflict in a T3 file. What T3 changed: `git diff vendor/herdr-t3~1 vendor/herdr-t3 -- <file>`. What we had: `git diff vendor/herdr-t3~1 HEAD -- <file>`.
   - Around one of our calls: take T3's new code and put the call back.
   - In a T3 function we deleted: keep it deleted, and see whether our replacement needs the same change. The headings of the Lists groups are in `mods/rushi-agents/headings.js`.
5. `git diff ORIG_HEAD -- layouts`: look over new blocks and options. `install.sh` picks up T3's new keys itself.
6. `scripts/check.sh`, `scripts/install.sh`, then compare both layouts with `cmd-alt-l`.

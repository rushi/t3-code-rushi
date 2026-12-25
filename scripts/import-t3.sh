#!/bin/sh
# Brings a herdr-t3 checkout's files in under this layout's names, committed to the vendor/herdr-t3 branch that main merges.
#   import-t3.sh <herdr-t3 checkout>              onto the branch
#   import-t3.sh <herdr-t3 checkout> --to <dir>   into an empty folder instead
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
. "$root/scripts/needs.sh"
usage="usage: import-t3.sh <herdr-t3 checkout> [--to <dir>]"
[ $# -eq 1 ] || { [ $# -eq 3 ] && [ "$2" = --to ]; } || { echo "$usage" >&2; exit 2; }
t3=$(cd "$1" && pwd)
[ -f "$t3/layouts/herdr-t3.json" ] || { echo "no herdr-t3 checkout at $t3" >&2; exit 1; }
[ -z "$(git -C "$t3" status --porcelain)" ] || { echo "uncommitted changes in $t3: the import couldn't name its version" >&2; exit 1; }

# Our names for the two mods. `t3-agents.rows` and `t3-inbox.rows` are shared state T3's own mods read, so they stay.
rename() { perl -pi -e 's/(?<![\w-])t3-(agents|inbox)(?![\w]|\.rows)/rushi-$1/g' "$@"; }

# T3 writes these in Chinese; ours are English translations, kept on main.
translated="GLOSSARY.md docs/internals/layout-implementation.md docs/internals/storage.md docs/internals/t3-tokens.md"

write() {
  to=$1
  mkdir -p "$to/mods" "$to/shared" "$to/layouts" "$to/scripts" "$to/tests/fixtures" "$to/docs"
  for name in agents inbox; do
    mkdir "$to/mods/rushi-$name"
    git -C "$t3" archive HEAD "mods/t3-$name" | tar -x -C "$to/mods/rushi-$name" --strip-components 2
    # A shared module's copy goes: shared/ has it, and build.sh puts it back.
    for f in "$to/mods/rushi-$name"/*.js; do
      [ ! -f "$t3/shared/$(basename "$f")" ] || { needs "$f"; basename "$f"; unlink "$f"; }
    done >> "$to/.wanted"
    needs "$to/mods/rushi-$name"/*.js "$to/mods/rushi-$name"/*.cjs 2>/dev/null >> "$to/.wanted" || true
    find "$to/mods/rushi-$name" -name '*.js' -o -name '*.cjs' | while read -r f; do rename "$f"; done
  done

  # Our link handler is ours, but it opens a file the way Files does: T3's root rule, and T3's panel.
  mkdir "$to/mods/rushi-links"
  git -C "$t3" show HEAD:mods/t3-files/model.js > "$to/mods/rushi-links/model.js"
  needs "$root"/mods/rushi-links/*.js "$to/mods/rushi-links/model.js" 2>/dev/null >> "$to/.wanted"

  # What those need in turn, until nothing new turns up.
  while :; do
    before=$(find "$to/shared" -type f | wc -l)
    for f in $(sort -u "$to/.wanted"); do
      [ -f "$t3/shared/$f" ] && [ ! -f "$to/shared/$f" ] || continue
      cp "$t3/shared/$f" "$to/shared/"
      needs "$t3/shared/$f" >> "$to/.wanted"
    done
    [ "$(find "$to/shared" -type f | wc -l)" -ne "$before" ] || break
  done
  unlink "$to/.wanted"
  cp "$t3/shared/check-kit.js" "$to/shared/"
  for f in "$t3"/shared/check-*.cjs; do
    module=$(basename "$f" .cjs); module=${module#check-}
    [ -f "$to/shared/$module.js" ] || continue
    if grep -qE '\.\./mods/|extras/mods' "$f"; then echo "left out: $(basename "$f") needs a mod that isn't here"; continue; fi
    if grep -q '"icons/' "$f"; then echo "left out: $(basename "$f") needs icons that aren't here"; continue; fi
    cp "$f" "$to/shared/"
  done

  cp "$t3/layouts/herdr-t3.svg" "$to/layouts/t3-code-rushi.svg"
  cp "$t3/layouts/herdr-t3.json" "$to/tests/fixtures/herdr-t3.json"
  # T3's icon lookup as it is: tests/check-icons.cjs runs it beside ours.
  mkdir "$to/tests/fixtures/t3-project"
  for f in store color space-arrival project; do cp "$t3/shared/$f.js" "$to/tests/fixtures/t3-project/"; done
  cp "$t3/layouts/herdr-t3.json" "$to/layouts/t3-code-rushi.json"
  rename "$to/layouts/t3-code-rushi.json"
  perl -pi -e 's/layouts\/herdr-t3\.svg/layouts\/t3-code-rushi.svg/' "$to/layouts/t3-code-rushi.json"
  cp "$t3/scripts/render-guard.cjs" "$to/scripts/"
  cp -R "$t3/types" "$to/types"
  cp -R "$t3/docs/internals" "$to/docs/internals"
  cp "$t3/AGENTS.md" "$to/docs/internals/t3-rules.md"
  cp "$t3/LICENSE" "$to/"
  for f in $translated; do [ ! -f "$to/$f" ] || unlink "$to/$f"; done
  find "$to/shared" "$to/mods" "$to/docs" "$to/tests" -name '*.js' -o -name '*.cjs' -o -name '*.md' | while read -r f; do
    perl "$root/scripts/english.pl" "$f" > "$to/.english" || exit 1
    cat "$to/.english" > "$f"
  done || return 1
  unlink "$to/.english"
}

if [ $# -eq 3 ]; then
  mkdir -p "$3"
  [ -z "$(ls -A "$3")" ] || { echo "$3 isn't empty" >&2; exit 1; }
  write "$(cd "$3" && pwd)"
  exit
fi

branch=vendor/herdr-t3
mkdir -p /tmp/ai-temp-data
tree=$(mktemp -d /tmp/ai-temp-data/vendor.XXXXXX)/tree
trap 'git -C "$root" worktree remove --force "$tree" 2>/dev/null || true' EXIT
was=
if git -C "$root" rev-parse -q --verify "refs/heads/$branch" >/dev/null; then
  was=$(git -C "$root" log -1 --format=%b "$branch")
  git -C "$root" worktree add -q "$tree" "$branch"
  git -C "$tree" rm -rqf .
else
  git -C "$root" worktree add -q --orphan -b "$branch" "$tree"
fi
write "$tree"
git -C "$tree" add -Af
now=$(git -C "$t3" rev-parse HEAD)
if [ "$was" = "$now" ] && git -C "$tree" diff --cached --quiet; then echo "$branch already has this version"; exit; fi
# Empty when only the Chinese docs changed: the branch still says which T3 it is.
git -C "$tree" commit -q --allow-empty -m "vendor: herdr-t3 $(git -C "$t3" rev-parse --short=7 HEAD)" -m "$now"
git -C "$root" log -1 --format='%h %s' "$branch"
[ -n "$was" ] || exit 0
changed=$(git -C "$t3" diff --name-only "$was" "$now" -- $translated 2>/dev/null) || changed="$translated (couldn't compare with $was)"
[ -z "$changed" ] || printf 'T3 changed what these translate. Bring it into ours, from git -C %s diff %s %s -- <file>:\n%s\n' "$t3" "$was" "$now" "$changed"

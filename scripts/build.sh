#!/bin/sh
# Assembles .build/mods: each mod with the shared modules it reaches. A mod can't import outside its folder.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
. "$root/scripts/needs.sh"
out=$root/.build/mods
mkdir -p "$out"
for mod in "$root"/mods/*/; do
  name=$(basename "$mod")
  rsync -a --delete --delete-excluded --exclude .DS_Store "$mod" "$out/$name/"
  while :; do
    missing=
    for f in $(needs $(find "$out/$name" -maxdepth 1 -name '*.js' -o -maxdepth 1 -name '*.cjs')); do
      [ ! -f "$out/$name/$f" ] || continue
      [ -f "$root/shared/$f" ] || { echo "$name needs $f, which is neither in it nor in shared/: $(grep -lF "\"./$f\"" "$out/$name"/*.*js | xargs -n1 basename | tr '\n' ' ')" >&2; exit 1; }
      cp "$root/shared/$f" "$out/$name/"
      missing=1
    done
    [ -n "$missing" ] || break
  done
done

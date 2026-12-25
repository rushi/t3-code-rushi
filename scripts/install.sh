#!/bin/sh
# Puts the layout, its mods and its keys into a Herdr App home, beside herdr-t3. T3's and Review's files aren't written.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
app=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
stop() { echo "$1, nothing changed" >&2; exit 1; }

for tool in jq rsync herdr-app; do command -v "$tool" >/dev/null || stop "install needs $tool"; done
[ -f "$app/layouts/herdr-t3.json" ] || stop "herdr-t3 isn't installed in $app"
for mod in t3-actions t3-agents t3-chrome t3-files t3-home t3-inbox t3-menu t3-new-menu t3-pane t3-picker t3-spaces t3-tabs review pulls-review; do
  [ -f "$app/mods/$mod/main.js" ] || stop "$app has no $mod: install herdr-t3 and its Review extra first"
done
jq -e 'type == "object"' "$app/keys.json" >/dev/null 2>&1 || stop "$app/keys.json isn't a JSON object"

"$root/scripts/build.sh"
for mod in rushi-agents rushi-inbox rushi-links; do
  out=$(herdr-app check "$root/.build/mods/$mod" 2>&1) || { echo "$out" >&2; stop "Herdr refuses $mod"; }
done

# Our keys are herdr-t3's as installed. The base file is what the last install gave: a key that differs from it is the
# person's own, moved or removed, and stays so; the rest follow T3. A section that's gone was reset, not emptied key by key:
# it starts over, and herdr-t3's with ours, as T3's update brings that one back without our key.
base=$app/.t3-code-rushi-keys.json
[ -f "$base" ] || echo '{}' > "$root/.build/base.json"
[ ! -f "$base" ] || cp "$base" "$root/.build/base.json"
jq --slurpfile base "$root/.build/base.json" '
  . as $now | $base[0] as $base
  | { "layout:t3-code-rushi": (($now["layout:herdr-t3"] // {}) + { "cmd-alt-l": "layout.switch:herdr-t3" }),
      "mod:rushi-agents": ($now["mod:t3-agents"] // {}), "mod:rushi-inbox": ($now["mod:t3-inbox"] // {}),
      "layout:herdr-t3": { "cmd-alt-l": "layout.switch:t3-code-rushi" } } as $given
  | reduce ($given | keys[]) as $s ({ keys: $now, given: $given };
      ($now[$s] // {}) as $mine
      | (if ($now | has($s)) and ($now | has("layout:t3-code-rushi")) then $base[$s] // {} else {} end) as $was
      | ($mine | with_entries(select($was[.key] != .value))) as $own
      | ($was | with_entries(select(.key as $k | $mine | has($k) | not))) as $removed
      | .keys[$s] = (if $s == "layout:herdr-t3" then $mine else {} end)
          + ($given[$s] | with_entries(select(.key as $k | $removed | has($k) | not))) + $own)' "$app/keys.json" > "$root/.build/keys.json"

for mod in rushi-agents rushi-inbox rushi-links; do
  rsync -a --delete --delete-excluded --exclude '/check*' --exclude gpui-kit.d.ts --exclude jsconfig.json "$root/.build/mods/$mod/" "$app/mods/$mod/"
done
# The installed layout, if someone changed it since the last install, is kept beside the new one.
layout=$app/layouts/t3-code-rushi.json new=$root/layouts/t3-code-rushi.json stamp=$(date +%Y%m%d%H%M%S)
if [ -f "$layout" ] && ! cmp -s "$layout" "$new" && [ "$(cksum < "$layout")" != "$(jq -r '.installed // ""' "$root/.build/base.json")" ]; then
  cp -p "$layout" "$layout.bak-$stamp"
  echo "Your changes to the installed layout are in $layout.bak-$stamp"
fi
cp "$root/layouts/t3-code-rushi.svg" "$new" "$app/layouts/"
if ! jq -e --slurpfile new "$root/.build/keys.json" '. == $new[0].keys' "$app/keys.json" >/dev/null; then
  cp -p "$app/keys.json" "$app/keys.json.bak-$stamp"
  jq .keys "$root/.build/keys.json" > "$app/.keys.json.new"
  mv "$app/.keys.json.new" "$app/keys.json"
fi
jq --arg sum "$(cksum < "$new")" '.given + { installed: $sum }' "$root/.build/keys.json" > "$base"
echo 'Installed. Pick "T3 Code (Rushi)" in Settings > Look, or press cmd-alt-l in herdr-t3.'

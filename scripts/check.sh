#!/bin/sh
# Every check this repo has: `herdr-app check` and `tsc` on each built mod, the icons they name, then every check file.
set -u
# Run as a git hook, git's own variables would point the checks' throwaway repositories at this one.
unset GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE GIT_PREFIX GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
root=$(cd "$(dirname "$0")/.." && pwd)
app=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
cd "$root" || exit 1
fail=0
scripts/build.sh || exit 1

# T3's flags (its scripts/check.sh): the jsconfig.json `herdr-app check` writes has defaults that fail these mods.
ts="--noUnusedLocals --noEmit --allowJs --checkJs --target ES2022 --module ES2022 --moduleResolution bundler --lib ES2022 --strict
  --strictNullChecks false --noImplicitAny false --useUnknownInCatchVariables false --skipLibCheck"
check_mod() {
  herdr-app check "$1" 2>&1 || { echo "FAIL herdr-app check $1"; return; }
  # `herdr-app check` gives a mod with no view (a link handler) no type file of its own: one of T3's is the same.
  kit="$1"gpui-kit.d.ts; [ -f "$kit" ] || kit=$app/mods/t3-files/gpui-kit.d.ts
  bunx -p typescript tsc $ts "$1"*.js "$kit" types/*.d.ts 2>&1 || echo "FAIL tsc $1"
}
# render-guard.cjs: what Herdr refuses while a view draws fails the check, as it would in the app. From the app's home, as T3 runs them.
check_file() { (cd "$app" && node -r "$root/scripts/render-guard.cjs" "$root/$1" 2>&1) || echo "FAIL $1"; }

logs=.build/logs
mkdir -p "$logs"
report() {
  wait
  for f in "$logs"/*.log; do ! grep -q '^FAIL' "$f" || { tail -20 "$f"; fail=1; }; unlink "$f"; done
}
for d in .build/mods/*/; do check_mod "$d" > "$logs/$(basename "$d").log" & done
for f in .build/mods/*/check*.cjs shared/check*.cjs; do check_file "$f" > "$logs/$(basename "$f").log" & done
report
# Apart: check-install.cjs builds .build again.
for f in tests/check*.cjs; do check_file "$f" > "$logs/$(basename "$f").log" & done
report

# A wrong icon path draws nothing and raises nothing.
for p in $(grep -rhoE --include='*.js' --exclude=gpui-kit.d.ts 'mods/rushi-[a-z-]+/[a-z0-9/-]+\.svg' .build/mods | sort -u); do
  [ -f "$p" ] || { echo "FAIL no such icon: $p"; fail=1; }
done

[ "$fail" = 0 ] && echo "all checks passed"
exit "$fail"

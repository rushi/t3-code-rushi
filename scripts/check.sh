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
  bunx -p typescript tsc $ts "$1"*.js "$1"gpui-kit.d.ts types/*.d.ts 2>&1 || echo "FAIL tsc $1"
}
for d in .build/mods/*/; do check_mod "$d" > "${d%/}.log" & done
wait
for d in .build/mods/*/; do ! grep -q '^FAIL' "${d%/}.log" || { tail -20 "${d%/}.log"; fail=1; }; done

# A wrong icon path draws nothing and raises nothing.
for p in $(grep -rhoE --include='*.js' --exclude=gpui-kit.d.ts 'mods/rushi-[a-z-]+/[a-z0-9/-]+\.svg' .build/mods | sort -u); do
  [ -f "$p" ] || { echo "FAIL no such icon: $p"; fail=1; }
done

# render-guard.cjs: what Herdr refuses while a view draws fails the check, as it would in the app. From the app's home, as T3 runs them.
for f in $(find .build/mods shared tests -name 'check*.cjs' | sort); do
  out=$(cd "$app" && node -r "$root/scripts/render-guard.cjs" "$root/$f" 2>&1) || { echo "FAIL $f"; echo "$out" | tail -20; fail=1; }
done
[ "$fail" = 0 ] && echo "all checks passed"
exit "$fail"

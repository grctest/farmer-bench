# Validation evidence — raw command output

Captured during the v2 analysis-only audit. Commands were read-only; no repository
state was modified to make any check pass. The filesystem intermittently returned
`EIO (os error 5)`, which is the dominant cause of the failures below.

## Environment

```
$ bun --version            # via node_modules/bun/bin/bun.exe (direct path)
1.3.14
$ command -v lat
(no output; no lat CLI)
$ ls node_modules/.bin/lat*
ls: cannot access 'node_modules/.bin/lat*': No such file or directory
```

## Line-ending check (prior F-10 prerequisite — now resolved)

```
$ for f in src/farmbench/core/{calendar,canonical,errors,money,units}.ts; do ... grep -qU $'\r' ...; done
LF:   src/farmbench/core/calendar.ts
LF:   src/farmbench/core/canonical.ts
LF:   src/farmbench/core/errors.ts
LF:   src/farmbench/core/money.ts
LF:   src/farmbench/core/units.ts
```

## `bun run lint`

```
$ bun run lint
$ biome check src tests scripts
/workspace/farmer-bench/scripts internalError/io  INTERNAL
  × Input/output error (os error 5)
/workspace/farmer-bench/tests internalError/io  INTERNAL
  × Input/output error (os error 5)
/workspace/farmer-bench/src/farmbench internalError/io  INTERNAL
  × Input/output error (os error 5)
/workspace/farmer-bench/biome.json internalError/fs
  × Cannot read file. Caused by: Input/output error (os error 5)
configuration
  × Biome exited because the configuration resulted in errors. Please fix them.
error: script "lint" exited with code 1
EXIT:1
```
A direct `node_modules/@biomejs/biome/bin/biome check src tests scripts` produced
the same EIO diagnostics (exit 1). `biome --version` → `Version: 2.6.4` works, so
the binary is fine; the filesystem reads are not.

## `bun run types`

```
$ bun run types
$ tsc --noEmit
error TS6053: File '/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts' not found.
error TS6053: File '/workspace/farmer-bench/src/farmbench/engine/calibration-registry.ts' not found.
error TS6053: File '/workspace/farmer-bench/src/farmbench/engine/spatial/parallel/pool.ts' not found.
error TS6053: File '/workspace/farmer-bench/src/farmbench/engine/spatial/parallel/shards.ts' not found.
error TS6053: File '/workspace/farmer-bench/src/farmbench/engine/state/canonical.ts' not found.
error TS6053: File '/workspace/farmer-bench/src/farmbench/engine/state/field-state.ts' not found.
error TS6053: File '/workspace/farmer-bench/src/farmbench/public/season.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/machinery-system.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/v3-owned-fixes.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/v3-w3b-owned-fixes.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/value-added-processing.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/w2-soil-water-nutrient-physics.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/w8-integration-hooks.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/w9-environmental-externalities.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/engine/waste-rumour-ancillary.test.ts' not found.
error TS6053: File '/workspace/farmer-bench/tests/unit/validity/season-gates.test.ts' not found.
EXIT:2
```
Spot check confirmed the files exist in the directory listing but are unreadable:
```
$ ls -la src/farmbench/cli/commands/verify-run.ts
ls: ... Input/output error
-rw-r--r-- 1 opencode opencode 2099 Nov 16 01:30 src/farmbench/cli/commands/verify-run.ts
```

## `bun run check`

```
$ bun run check
$ bun run lint && bun run file-size && … && bun run test
$ biome check src tests scripts
/usr/bin/bash: line 1: /workspace/farmer-bench/node_modules/.bin/biome: Input/output error
error: script "lint" exited with code 126
error: script "check" exited with code 126
EXIT:126
```

## Docs-coverage probe (read-only)

```
$ bun scripts/check-docs-coverage.ts
EIO: i/o error, open 'src/farmbench/tools/registry'
    path: "src/farmbench/tools/registry", syscall: "open", errno: -5, code: "EIO"
Bun v1.3.14 (Linux x64)
EXIT:1
```
Script source (read successfully after retries) confirms: default `--min=60`,
`hasDocComment()` checks only that the preceding non-blank line ends with `*/`,
and no `package.json` script invokes it.

## Lat tooling

```
lat_check            -> "Check failed"
lat_locate("Money and rounding") -> "No sections matching query."
lat_search(...)      -> "No results found."
```

## Direct backlink-target grep (fallback — succeeded)

```
$ grep -rnE '^#{1,6} (…)' lat.md/*.md
lat.md/architecture.md:15:## Run lifecycle
lat.md/architecture.md:21:## Rulesets and comparability
lat.md/core-primitives.md:13:## Money and rounding
lat.md/core-primitives.md:19:## Units
lat.md/core-primitives.md:25:## Calendar
lat.md/design-decisions.md:7:## Determinism first
lat.md/design-decisions.md:13:## Comparability contracts
lat.md/design-decisions.md:25:## Hash order
lat.md/design-decisions.md:31:## Realism behind data presence
lat.md/design-decisions.md:37:## Evidence over claims
lat.md/design-decisions.md:43:## Gameability resistance
lat.md/design-decisions.md:49:## Resource discipline
lat.md/error-model.md:13:## Tool result codes
lat.md/finance.md:13:## Night settlement
lat.md/simulation.md:13:## Tick ordering
```
All section-4 `@lat:` targets resolved. Source `@lat:` lines were confirmed in
`tick.ts`, `run-config.ts`, `observe.ts`, `tool-codes.ts` by grep (and in
`money.ts`, `calendar.ts`, `errors.ts`, `units.ts`, `exploits.ts`, `lod.ts`,
`methodology.ts` by direct read).

## Boilerplate counts (lower bound; EIO truncated some files)

```
Named X used across:       127
Shared X used across:      237
Structured X exchanged between: 559
All one-line /** ... */ :  8194
Total comment lines:       9099
```
These are lower bounds because the shell scans hit EIO on several directories;
the prior audit measured ~1,676 templated restatements of ~18,095 comment lines.
The trend (large remaining tail) is the finding; the exact totals are not
certifiable in this environment.

## Git

```
$ git status --porcelain
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
```
No git config was changed.

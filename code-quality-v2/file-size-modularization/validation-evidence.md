# Validation evidence — raw command outputs

All commands were read-only against the repo; no `--update`, no git-config write, no source edit. Some commands were retried because the workspace filesystem intermittently returns `EIO`. Snapshot gates were run against a faithful `/tmp` copy (`cp -a` of `src`, `tests`, `scripts`, `docs`, configs; verified line counts of the 12 oversized files match the repo exactly).

## E1 — Toolchain

```
$ ./node_modules/.bin/bun --version
1.3.14
```

## E2 — `bun run file-size` (blocked)

```
$ GIT_CONFIG_GLOBAL=/tmp/opencode/gitcfg ./node_modules/.bin/bun run file-size
$ bun run scripts/check-file-length.ts
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
	git config --global --add safe.directory /workspace/farmer-bench
...
error: script "file-size" exited with code 1
```

With a temporary global config (no repo change):

```
warning: could not open directory 'agent-environmental-readiness/...': Input/output error
...
EIO: i/o error, open '/workspace/farmer-bench/agent-environmental-readiness-v2/.../README.md'
      at collectOversized (/workspace/farmer-bench/scripts/check-file-length.ts:53:22)
error: script "file-size" exited with code 1
```

## E3 — Independent line count (equivalent to `check-file-length.ts:60-65`)

```
TOTAL=1690  OVER_1500=23
--- all files > 1500 lines ---
2088	src/farmbench/engine/observe-views.ts
2019	src/farmbench/tools/registry/finance.ts
1784	src/farmbench/tools/registry/advanced-systems.ts
1648	src/farmbench/runner/dispatcher.ts
1632	src/farmbench/engine/scheduler/index.ts
1593	src/farmbench/tools/livestock/registry-livestock.ts
1552	src/farmbench/validity/calibration.ts
1535	src/farmbench/engine/weather.ts
1529	src/farmbench/tools/registry-work-orders.ts
1509	src/farmbench/catalog/source-register.ts
1508	src/farmbench/tools/registry/machinery.ts
1507	src/farmbench/engine/crop-completion.ts
2240	docs/reference/tools.json
1584	docs/reference/tools/field-work.json
1574	docs/reference/tools/field-work-2.json
1572	docs/reference/tools/field-work-7.json
1528	docs/reference/tools/field-work-10.json
1515	docs/reference/tools/scheduler-5.json
1504	docs/reference/tools/field-work-9.json
1503	docs/reference/tools/scheduler-3.json
1503	docs/reference/tools/scheduler-6.json
1502	docs/reference/tools/scheduler-2.json
1501	docs/reference/tools/field-work-8.json
```

`wc -l` on the 12 source paths reproduced every count above. `scripts/file-size-baseline.json` contains exactly those 12 source paths at those counts (plus the 11 generated JSON files).

## E4 — Static gates (passing, unchanged tree, faithful snapshot)

```
$ bun run function-size
$ bun run scripts/check-function-length.ts
Function-length gate passed (595 files, 0 ratcheted exceptions).

$ bun run cycles
$ bun run scripts/check-import-cycles.ts
No runtime import cycles found

$ bun run orphans
$ bun run scripts/check-orphan-modules.ts
Orphan-module check passed (470 layer files).

$ bun run arch
$ bun run scripts/check-architecture.ts
Architecture boundaries passed (291 engine file(s)).

$ bun run unused-exports
$ bun run scripts/check-unused-exports.ts
Checked 228 accepted unused exports (21 removed; run --update)
```

## E5 — `api:barrels` / `reference:check` / golden (blocked by EIO)

```
$ bun run api:barrels
$ bun run scripts/check-api-barrels.ts
error: Cannot find module '@sinclair/typebox' from '.../src/farmbench/settings.ts'
... (after copying deps into snapshot)
error: Cannot find package 'ajv' from '.../src/farmbench/catalog/validate.ts'
error: script "api:barrels" exited with code 1

$ bun run reference:check
error: EIO reading "/workspace/farmer-bench/scripts/check-reference-year.ts"
error: script "reference:check" exited with code 1

$ bun test tests/golden        # snapshot
 4 pass
 1 fail
 1 error
 4 expect() calls
Ran 5 tests across 2 files. [290.00ms]
error: Cannot find package 'ajv' from '.../src/farmbench/catalog/validate.ts'
```
The golden failure is an artifact of the incomplete sandbox dependency copy, not a behavior change; it must not be reported as a repository defect.

## E6 — `lat check` (blocked)

```
lat_check tool -> "Check failed" (no diagnostics)
$ command -v lat
(no output)
$ lat check
/usr/bin/bash: line 1: lat: command not found
```

## E7 — API surface and baselines

```
$ grep -c '^    "' src/farmbench/api-manifest.json
1007

$ grep -c '^  "' scripts/unused-exports-baseline.json
249        # 228 accepted + 21 removed per gate output

$ grep -c 'src/' scripts/file-size-baseline.json
12

$ grep -nE '(scheduler/index|weather\.ts|dispatcher\.ts|calibration\.ts)' scripts/unused-exports-baseline.json
140:  "src/farmbench/engine/scheduler/index.ts:isHaulOperation",
141:  "src/farmbench/engine/scheduler/index.ts:slipForOperator",
199:  "src/farmbench/engine/weather.ts:amesSolarAnchorGapForRun",
200:  "src/farmbench/engine/weather.ts:wetStateForDay",
209:  "src/farmbench/runner/dispatcher.ts:chargeSessionRound",
225:  "src/farmbench/validity/calibration.ts:bandSource",
226:  "src/farmbench/validity/calibration.ts:calibrateCatalogRevenue",
227:  "src/farmbench/validity/calibration.ts:summarizeCalibration",
```

## E8 — AST symbol map (excerpts supporting step 3)

```
### src/farmbench/engine/observe-views.ts (2089 split lines)
  310-828 (519) function buildSalesObservationSlices
  909-1666 (758) export function buildObservationContext
  1668-2088 (421) export function buildObservationTail

### src/farmbench/runner/dispatcher.ts
  881-1528 (648) export function invokeToolCore
  1557-1648 (92) export function invokeBatch

### src/farmbench/engine/scheduler/index.ts
  343-839 (497) export function runScheduler
  1259-1632 (374) export function createSchedulerSystem

### src/farmbench/validity/calibration.ts
  309-1117 (809) export const CALIBRATION_BANDS

### src/farmbench/engine/crop-completion.ts
  740-1341 (602) function applyHarvestCompletion

### src/farmbench/catalog/source-register.ts
  40-1314 (1275) export const SOURCE_REGISTER
  1321-1409 (89) export const REQUIRED_SOURCE_CONSTANT_IDS

### src/farmbench/tools/registry/machinery.ts
  180-1508 (1329) export const machineryToolEntries
```

## E9 — Public API consumers and `lat.md` links

```
$ sed -n '51,63p' src/farmbench/public/ops-runner.ts
export type { ToolEnvelope, ToolFailureData, ToolSession } from '../runner/dispatcher.ts';
export { createSession, invokeBatch, invokeTool, isFailedEnvelope,
         isSuccessfulEnvelope, sessionState } from '../runner/dispatcher.ts';

$ grep -c 'validity/calibration.ts#' lat.md/validity.md
2 lines (13 links total: runCalibrationSweep, REVENUE_GUARDRAIL, evaluateCalibrationBand,
assertCalibrationBand, B2_/D2_CALIBRATION_DOMAINS, calibrationEvidence,
calibrateCatalogRevenue, evaluateCalibrationBands, CALIBRATION_BANDS,
calibrationAcceptanceGate, CALIBRATION_DEVIATION_REVIEWS, deviationReviewFor)

$ grep -n '@lat:' <12 oversized files>
observe-views.ts: (none)
finance.ts:149-150; advanced-systems.ts:1761; dispatcher.ts:241,795-796;
scheduler/index.ts:183; registry-livestock.ts:97; calibration.ts:38;
weather.ts:54,130,610,710; registry-work-orders.ts:177-178;
source-register.ts:34; machinery.ts:177-178; crop-completion.ts:1343
```

## E10 — Cross-check artifact (not used as evidence)

`code-quality/file-size-modularization/findings-and-fixes.md` was read as a light cross-check only. It lists eight oversized source files and counts `observe-views.ts` at 1,929, `finance.ts` at 2,077, `dispatcher.ts` at 1,570 and the manifest at 1,000 exports — all drifted from current values.

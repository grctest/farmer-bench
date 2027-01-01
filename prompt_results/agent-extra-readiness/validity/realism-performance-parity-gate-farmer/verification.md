# Verification

Audit date: 2026-12-30. Tooling: Bun 1.5.0, Node v26.15.1, Linux x64 (AMD Ryzen 7 5800X, 8 cores). All probes were bounded and seed-1 where a farm seed was needed; no live model provider was invoked and no full-year/release-suite job was run.

## Evidence classes

- `docs-verified`: read the required `lat.md` sections plus root `README.md`.
- `source-verified`: file presence, symbol presence, live-caller chain and identifier occurrence checked in the current tree.
- `runtime-probed`: direct bounded module/CLI invocation, with observed values recorded below.

## Source anchors

| Anchor | Present | Exported | Live caller / note |
|---|---|---|---|
| `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` | yes | yes | `checkBudget`, `runPerformanceSuite`, `scripts/validity-gates.ts` |
| `src/farmbench/validity/performance.ts#measureBudget` | yes | yes | `runPerformanceSuite` |
| `src/farmbench/validity/performance.ts#checkBudget` | yes | yes | `measureBudget`, `tests/unit/zz-todo-v3-contracts.test.ts` |
| `src/farmbench/validity/performance.ts#runPerformanceProfile` | yes | yes | `scripts/validity-gates.ts` (`--profile`, `--self-check`, `--collect`) |
| `src/farmbench/validity/performance.ts#comparePerformanceProfile` | yes | yes | `performanceProfileGate` (`scripts/validity-gates.ts`) |
| `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline` | yes | yes | `runPerformanceProfile`, `scripts/bench/parallel-workers.ts`, `grid-tick.ts` |
| `src/farmbench/validity/performance.ts#checkRulesetParity` | yes | yes | `scripts/validity-gates.ts#runSelfCheck` only |
| `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` | yes | yes | tick system path; not used by performance profile |

The `runPerformanceProfile` "zero-caller" note from the prior report is no longer true; it has multiple live callers.

## `lat.md` references checked

| Reference | Resolved |
|---|---|
| `lat.md/validity.md#Calibration and performance` | yes |
| `lat.md/validity.md#Performance profile evidence` | yes |
| `lat.md/validity.md#Publication gates` | yes |
| `lat.md/engine-support.md#Zones and spatial readers` | yes |
| `lat.md/runner-internals.md#Concurrency and commit helpers` | yes |
| `lat.md/spatial-internals.md#Shards and reference close` | yes |
| `lat.md/spatial-realism.md#Parallel determinism and caching` | yes |
| `lat.md/state-model.md#Core and extensions` | yes |
| `lat.md/architecture.md#Rulesets and comparability` | yes |
| `lat.md/validity-evidence.md#Automated evidence assembly` | yes |

## Probe commands and observations

### 1. Seed-1 parity / budgets / comparisons

Command: `bun /tmp/probe-rppg.ts` (bounded; 4 ticks).

- `createRun({seed:'1'})`: `gridTickEnabled: true`, field `200 x 809` cells at `cellM:1`, two zones, opening NAV `22,137,700`.
- `checkRulesetParity({seed:'1', ticks:1})`: pass; `hashIdentical: true`, `navIdentical: true`, final NAV `22,139,504`.
- `checkRulesetParity({seed:'1', ticks:4})`: pass; final NAV `22,138,234`, `standardHash === controlHash = f196c482...`; realism hash `6380c6e9...` differs as expected.
- `nightClose` parity: `Object.is` true and digests equal for shard counts 1/2/4/8, both layers 1 and 3; scalar values `0.8499602575533354` and `0.8508621417758842`.
- `checkBudget('tick', 49)`: pass; `checkBudget('tick', 3500)`: fail.
- One seed-1 `endPhase`: **2,926 ms**; `checkBudget` failed against 50 ms.
- `checkBudget('grid_night_close', 10)`: threw `RangeError: unknown performance budget: grid_night_close`.
- Comparison injections: good profile pass; p95 301 > 300 fails; parity mismatch fails; missing required label fails; unlabelled extra sample passes default and fails strict; strict gate 751 > 750 fails.

### 2. Seed-1 dispatcher surface

Command: `bun /tmp/probe-dispatch-seed1.ts`.

- `get_observation` returned `ok: true`, `code: OK`, `stateHash: 6a7c4d71...`, `navCents: 22,137,700`.
- `get_validity_status` returned `ok: true`; its keys are `gateIds`, `strictGateIds`, `schemaRollout`, `authority`, `catalogProvenance`, `publicationCommand`; output contains neither "performance" nor "parity".
- `createSession` stamps market rhythm and changes the canonical state hash from the raw `createRun` opening (`0474cbec...` -> `6a7c4d71...`); this is session setup behavior, not a parity violation.

### 3. Bounded performance profile

Command: `bun /tmp/probe-profile.ts` -> `runPerformanceProfile({samples: 1, warmupSamples: 0})`, wall time 15.4 s.

- Metadata: `platform: linux-x64`, `nodeVersion: v26.12.1`, `cpuModel: AMD Ryzen 7 5800X 8-Core Processor`, `loadAvg1: 3.22`, `warmupSamples: 0`, `timedSamples: 1`.
- Label p95s: `scoring_full` 4 ms, `grid_night_close` 1 ms, `phase_commit` 2 ms, `archive_write` 3 ms, `archive_verify` 1 ms, `manifest_write` 2 ms, `provider_day` 14,784 ms.
- `comparePerformanceProfile` pass: `true`, no failures.
- Profile JSON contains no `"seed"`, no `"catalogHash"`, and no `realismHash`; only the synthetic night-close parity arrays exist.

### 4. CLI smoke

Command: `bun src/farmbench/cli.ts smoke --seed 1` -> exit 0, 4 phases advanced, final clock day 2 morning, state hash `e4f7b0d0...`, and the command explicitly states it does not run farm mechanics.

## Known limitations

- No full-year (`tick-bench --year`) replay was run; it is a multi-hour workload in this workspace. The committed full-year baseline file (`realism/baseline/2026-12-01/baseline.perf.json`) was inspected instead.
- No full `validity:gates --self-check` / `--collect` or `scripts/release.ts` workflow was run (bounded-work instruction; the other report in this tree documents that the full suite times out).
- The `provider_day` p95 in the minimal profile is based on one timed sample with no warmup; it is evidence of the artifact shape, not a statistical performance claim.
- `checkRulesetParity` seed-1 probes cover 1 and 4 ticks only; no multi-day/year parity probe was executed.

## Summary

- Required source anchors: resolved; live-caller status recorded.
- Required docs: read/resolved.
- Runtime verdict: parity passes on bounded seed 1; comparator fails injected regressions; performance coverage does not exercise the live 1 m grid path and the tick budget is stale.


## Implementation verification (2027-01-01)

All checks below were run against the fixed tree on 2027-01-01 (Bun 1.5.0, Linux x64). Only narrow, targeted checks were run.

| Command | Result |
|---|---|
| `bun test tests/unit/validity/realism-parity-gate.test.ts` | 8 pass, 0 fail (identity fields, missing/failed ruleset parity, aggregate sentinel, live-grid baseline label, budget boundary, 161,800-cell fixture) |
| `bun test tests/unit/validity/performance.test.ts tests/unit/validity/ruleset-parity.test.ts` | 11 pass, 0 fail (including projection classification, opening-hash parity, default window >= 16) |
| `bun test tests/unit/engine/sharded-parity-fixes.test.ts` | 8 pass, 0 fail (adds 0/1/2/4/8 shard state/layer digest parity and fail-closed notice test) |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts -t 'performance baseline'` | 1 pass, 0 fail |
| `bunx biome check <8 touched files>` | No errors (after `--write` on `performance.ts` and the test files) |
| `bunx tsc -p /tmp/tsconfig.scoped.json --noEmit` (scoped to changed files + dependency graph) | exit 0 |
| `bun run types` | environment-limited: did not finish within a 240 s timeout (killed by SIGTERM); superseded by the scoped tsc check above |
| `bun /tmp/probe-profile2.ts` (`runPerformanceProfile({samples:1, warmupSamples:0})`) | wall 30.9 s; labels `scoring_full:4 grid_night_close:1 grid_live_night_close:60 phase_commit:3 archive_write:4 archive_verify:2 manifest_write:2 provider_day:14760`; `seed=performance-profile`, `catalogHash=6e686015e7…`, `rulesetId=realism_v1`, `spatial={"cellM":1,"zonesEnabled":true,"gridEnabled":true}`, `realismDomainsActive=true`; `rulesetParity.pass=true`, `openingHashIdentical=true`, `hashIdentical=true`; `baselineRows=8` all `within`; aggregate parity `shardCount=0` with `parities=1,2,4,8` |
| `bun run lat-coverage` | exit 1 on pre-existing tree-wide unanchored/duplicate `@lat` targets (not introduced by the touched files; the new test file carries an `@lat` citation) |

No golden/reference artifacts were recomputed. The committed `realism/baseline/2026-12-01/baseline.perf.json` was only read to pin `grid_live_night_close` (53.64 ms p95); no baseline file was edited.

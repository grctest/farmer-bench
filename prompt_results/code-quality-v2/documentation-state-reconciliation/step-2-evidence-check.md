# Step 2 — Evidence check (claim checklist)

Each claim from [step 1](step-1-claim-inventory.md) is traced to a source symbol, test, command output, or artifact. Status legend: **Implemented** = current code proves it; **Partial** = direction true but the wording overstates or understates reality; **Planned/Stale** = describes intent, a past state, or contradicts current code. All evidence commands are read-only; outputs are in [validation-evidence.md](validation-evidence.md).

## README.md

| ID | Status | Evidence |
|---|---|---|
| R-01 | Implemented | Module tree under `src/farmbench/` (core, catalog, engine, tools, persistence, providers); `README.md:3` inventory matches `package.json#scripts.check` coverage. |
| R-02 | Implemented | `docs/reference/scripted-year-baseline.json` attempts: seed 1 `profitable:false`, seeds 2/3 `true`. Direction correct. |
| R-03 | **Stale** | JSON profit cents are `-470,673 / +883,993 / +1,511,275`; README prints `-478,835 / +945,707 / +1,469,650`. `bun run reference:check` passes against the JSON, so the prose—not the artifact—is stale. |
| R-04 | Implemented | `scripts/check-reference-year.ts:13` `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`; `:41-52` fails both a false `true` below floor and a false `false` at/above floor. |
| R-05 | Implemented | `package.json#scripts.check` includes `reference:check`; check output shows `Reference year verified (3 seeds, 1 fields, 12 scenarios).` |
| R-06 | Implemented | `runRunCommand` keeps a no-op/scripted split (`cli/commands/run.ts:279-318`); no evaluation harness is invoked. Qualitative claim is conservative, not overstated. |
| R-07 | Implemented | `cli/commands/run.ts:182-187` default `noop_loop`; `:195-197` default `dispatcher`; probe `run --seed 1` returned `steps: 1460` (365×4 phases). |
| R-08 | Implemented | `run.ts:280-302` calls `runner/scripted.ts#runScriptedFarmYears`; probe returns `completedYears:1`, `ticks:1460`, `score`, `navCents`. |
| R-09 | Implemented | No `survivalist` driver exists in `RUN_SPECS` (`run.ts:22-27`); only `noop_loop`, `scripted_farm_year`, `ai`. |
| R-10 | Implemented | Artifact present with `days:365`, `years:1`, seeds `1/2/3`; `package.json#reference:year` regenerates it; `reference:check` passes. |
| R-11 | Implemented | `cli/commands/smoke.ts` exercises `phase` clock only; probe notice: `This smoke test does not run farm mechanics and is not a scored benchmark run.` |
| R-12 | Implemented | `run.ts:208-237` builds season args with no `--runs` (default `1` at `season/cli.ts:545`) → one attempt. |
| R-13 | Implemented | `run.ts` deterministic branches import scripted/dispatcher modules only; provider imports occur solely in the `ai` branch. |
| R-14 | Partial | Lifecycle exists (scripted driver plants/harvests through tools), but `lat.md/crop-operations.md` and the README's own "partial and uncalibrated" caveat mean this is intentionally not full calibration; wording is acceptable but should stay explicitly partial. |
| R-15 | Implemented | `run.ts:59-76` enum flags for `--ruleset`, `--cellM`, `--livestock-detail`; `docs/rulesets.md` present. |
| R-16 | Implemented | `engine/facade.ts:93-112` suppresses provenance stamping for canonical `standard` defaults; `prior code-quality determinism` checks and `api:check` pass. |
| R-17 | Implemented | `package.json` `engines.bun` and `packageManager` both `bun@1.3.14`; local bun reported `1.3.14`. |
| R-18 | Implemented | `settings.ts:2-5` uses a validated TypeBox schema; `loadSettings` is called by run/season/leaderboard commands. |
| R-19 | Implemented | `run.ts:239-246` injects configured API key as a redaction secret into `createLogger`; `logging.ts#createLogger` redacts configured secrets. |
| R-20 | Implemented | `persistence/run-manager.ts#createManagedRun` and writer-lock modules exist; scored-run path uses them (`run.ts:111-164`). |
| R-21 | Implemented | `run.ts:320-344` calls `persistScoredRun` only for `scripted_farm_year`; no-op probe produced no archive. |
| R-22 | Implemented | `package.json#scripts.check` lists 18 chained scripts; check output shows each stage banner through `bun test`. |
| R-23 | Implemented | `--help` lists provider commands separately; catalog/smoke/run deterministic probes emitted no provider activity. |
| R-24 | Implemented | `cli/commands/catalog.ts#runCatalogCommand`; probe printed counts plus `catalogHash: 55ee8970…`. |
| R-25 | Implemented | `RUN_SPECS` has no provider-only driver for these two; help text labels them deterministic. |
| R-26 | Implemented | `cli.ts:197-200` routes `season`; `run.ts:208-237` delegates one attempt; `season/cli.ts:545` default `runs:1`. |
| R-27 | Partial | `season/cli.ts:79` supports repeated `--seed`/`--model` plus `--runs`, so the CLI can stage a matrix; the "not yet integrated into a complete N×M evaluation workflow" claim is defensible only for the end-to-end publication/protocol workflow, not the CLI arguments. Reword to remove ambiguity. |
| R-28 | Implemented (policy) | No live provider was invoked in any probe; `--driver ai` requires explicit `--provider`/`--model` (`run.ts:190-193`). |
| R-29 | Implemented (policy) | `scripts/check-golden-updates.ts` implements exactly these two checks (`validateGoldenUpdate`). |
| R-30 | **Planned/Stale** | No `package.json` script and no repository CI workflow invokes `check-golden-updates.ts`; only its own `--help` usage references it. "checked on pull requests" is unproven in-tree. |
| R-31 | Implemented | `CONTRIBUTING.md`, `docs/adr/0000-template.md`, `CHANGELOG.md` all exist. |

## lat.md focus docs

| ID | Status | Evidence |
|---|---|---|
| L-01 | Implemented | Index entries resolve to real docs; manual link scan found 0 broken targets (step 5). |
| L-02 | Implemented | `cli.ts:72-256` routes every listed command; it also routes `validity`/`publish` (`cli.ts:213-247`) which the prose omits (minor incompleteness). |
| L-03 | Implemented | `run.ts:208-237` → `season/cli.ts:545` `runs:1`, provider-free deterministic branches otherwise. |
| L-04 | Implemented | `settings.ts#loadSettings`, `logging.ts#createLogger`, secrets injected at `run.ts:239-246`. |
| L-05 | Implemented | `runner/replay-cursor.ts`, `runner/results.ts#rebuildReportFromStoredScore` read stored snapshots/scores. |
| L-06 | Implemented | `cli/commands/play.ts#runPlayCommand` → `runner/play.ts#runPlayCli` → `createSession`/`invokeBatch` (same dispatcher as models). |
| L-07 | Implemented | `cli/commands/verify-run.ts:28` calls `assertStateInvariants` before manifest/archive verification at `:37-43`. |
| L-08 | Implemented | `cli-commands.md:5`; `catalog.ts` / `smoke.ts` do not import `withSingleRun`. |
| L-09 | Partial | `runLeaderboard` (`cli/commands/leaderboard.ts:63-64`) builds a rankable board and warns via `warnSmallBoard`; `runReport` (`cli/commands/report.ts:34`) only calls `rebuildReportFromStoredScore`, which applies no rankability filter (`runner/results.ts:1449-1486`). "Both" is false. |
| L-10 | Implemented | `cli/with-single-run.ts#withSingleRun` and `#SingleRunError` enforce single-run resolution. |
| L-11 | **Stale** | `gates.ts:17-27` `ValidityGateId` includes `V10`; `:174-185` `GATE_NAMES.V10 = 'Ranked sample sufficiency'`; `:187` comment says "V1-V9 plus V10". Docs calling nine gates authoritative contradict the symbol they cite. |
| L-12 | **Stale** | `gates.ts:240-242` evaluates V10 conditionally when `evidence.v10` is supplied; `validityReleaseReport` (`:250-258`) requires all returned gates to pass. |
| L-13 | Implemented | Symbols for nightly harness, calibration domains/bands, exploit bots, metamorphic IDs, and `ValidityVerifiers` all exist; `methodology:check` output shows 6/6 PASS. |
| L-14 | **Stale** | `validity-evidence.md:5` says evidence feeds V1–V9; the evidence bundle now includes V10 (remediation-state.md:9 already says so). |
| L-15 | **Stale** | Same numeric drift as R-03: JSON `-470,673 / +883,993 / +1,511,275` vs prose `-478,835 / +945,707 / +1,469,650`. |
| L-16 | Implemented | `check-reference-year.ts:13,41-52`; `reference:check` passes. |
| L-17 | Implemented | Cited symbols exist; `bun run check` security/methodology/api stages pass in the local snapshot. |
| L-18 | **Stale** | `scoring.md:23` calls the publication gates V1–V9 while linking `ValidityGateId` (which has V10). |
| L-19 | Implemented | `remediation-state.md:9` already states V10 and mandatory verifiers; matches `gates.ts`/`publish-gate.ts`. |
| L-20 | Implemented | Direction matches JSON (seed 1 unprofitable, 2–3 profitable); no numbers quoted here, so no drift. |
| L-21 | Partial | `code-quality-improvements.md:27` asserts all gates green and a single known fixture failure; current `bun test` has a reproducible leaderboard-test failure (step 6) and could not finish. Claim should be time-qualified. |
| L-22 | Not re-verified in depth | Audit-recorded findings (testing-readiness.md:11,15). This pass focused on command/gate/artifact claims; those narrative findings are out of the reconciliation scope and were not re-probed. |
| L-23 | **Stale** | `agent-readiness.md:77` repeats the stale trio `+945,707 / +1,469,650 / −478,835`. |
| L-24 | Implemented | Every `navigation.md` wiki link resolves; no subsystem was renamed by this reconciliation. |

## Status totals

- Implemented: 42
- Partial: 4 (R-14, R-27, L-09, L-21)
- Stale/Planned: 8 (R-03, R-30, L-11, L-12, L-14, L-15, L-18, L-23) — R-03/L-15/L-23 are one drift family across three files; see [findings-and-fixes.md](findings-and-fixes.md).
- Not re-verified in depth: 1 (L-22, audit-recorded findings outside this pass's scope).

(42 + 4 + 8 + 1 = 55 claims.)

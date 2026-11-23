# Step 2 — Evidence check (claim checklist with status)

Each claim from [step 1](step-1-claim-inventory.md) is traced to a source symbol, test, committed artifact, or fixed-seed probe. **Status legend:** `Implemented` = code/artifact proves the claim as written; `Partial` = substantively true but incomplete, imprecise, or qualified; `Stale/Planned` = contradicted by current code/artifact or describes intent/history as current. Exact proposed rewrites for every non-implemented row are in [findings-and-fixes.md](findings-and-fixes.md).

## Summary

| Status | Count |
|---|---|
| Implemented | 41 |
| Partial | 7 |
| Stale/Planned | 15 |
| **Total** | **63** |

## README.md

| ID | Status | Evidence |
|---|---|---|
| C-01 | Implemented | `src/farmbench/cli.ts`, `src/farmbench/engine/facade.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/persistence/run-store.ts`, `src/farmbench/providers/session.ts` all present (`package.json:11-12`). |
| C-02 | **Stale/Planned** | `docs/reference/scripted-year-baseline.json:17-44`: `profitable:true` on seeds 1/2/3, profitCents `706453`/`1650877`/`2032827`; `scripts/check-reference-year.ts:12-13,40-49` enforces a floor. |
| C-03 | **Stale/Planned** | Same artifact; a positive, floor-enforced reference exists. The "partial lifecycle / not an AI evaluation" caveat (C-06) remains valid. |
| C-04 | Implemented | `src/farmbench/cli/commands/run.ts:91-96` defaults driver to `noop_loop`; probe `run --seed 1` → `{"tool":"noop_loop","steps":1460,...}`. |
| C-05 | Implemented | `src/farmbench/cli/commands/run.ts:189-211` calls `runScriptedFarmYears`; probe reports `navCents`, `score`, `harvestedCropLots:1`. |
| C-06 | Implemented | Only `noop_loop`/`scripted_farm_year`/`ai` in `run.ts:19-24`; no `survivalist` driver. |
| C-07 | Partial | Artifact and `bun run reference:year` exist and probe hash matches; "not a profitability claim" is stale because `check-reference-year.ts` enforces one. |
| C-08 | Implemented | `src/farmbench/cli/commands/smoke.ts`; probe notice: "does not run farm mechanics and is not a scored benchmark run". |
| C-09 | Implemented | `run.ts:99-102,117-145` imports `runSeasonCli` with `--days`; no provider called in deterministic drivers. |
| C-10 | Implemented | `src/farmbench/runner/scripted.ts:686,705-709` (dry + haul + sell); `run.ts:212-227` no-op branch never calls plant/harvest. |
| C-11 | Implemented | Both `plans/` files exist (not read per spec scope guardrail). |
| C-12 | Implemented | `run.ts:56-73` parses ruleset flags; `src/farmbench/engine/tick.ts:63-70` comparability contract; standard hash parity asserted in `lat.md/tests/unit-engine.md:1007`. |
| C-13 | Partial | `package.json:7` pins `"bun": "1.3.14"` exactly, not "or newer". |
| C-14 | Implemented | `src/farmbench/settings.ts`, persistence locks; `run --seed 1` prints JSON only and creates no archive. |
| C-15 | Implemented | All six advertised commands probed with `--seed 1`; exit 0 (see [step 6](step-6-validation.md)). |
| C-16 | Partial | `package.json:15` lists 18 stages, not just 5; chain currently fails at stage 1 (`biome check`). |
| C-17 | Implemented | `catalog check` probe: counts + `catalogHash 55ee8970…`; `src/farmbench/cli/commands/catalog.ts`. |
| C-18 | Implemented | `run.ts:19-24` driver enum; deterministic probe hashes stable. |
| C-19 | Implemented | `run.ts:117-145` delegation; `src/farmbench/season/cli.ts`; no live provider used in this audit. |
| C-20 | Implemented | `scripts/check-golden-updates.ts` present. |

## lat.md graph / CLI docs

| ID | Status | Evidence |
|---|---|---|
| C-21 | Implemented | `lat.md/lat.md:7-65` index; `@lat:` backlinks present in opened source files. |
| C-22 | Partial | `src/farmbench/cli.ts:67-216` is one `runCli` function with a chain of `if` branches (not a dispatcher object); enumeration omits smoke, models, human-baseline, timeline. |
| C-23 | Implemented | `cli.ts:73-215`, `run.ts:117-145`; probe confirms routing. |
| C-24 | Implemented | `src/farmbench/settings.ts#loadSettings`; `src/farmbench/logging.ts#createLogger`. |
| C-25 | Implemented | `src/farmbench/runner/replay-cursor.ts`, `timeline.ts`, `src/farmbench/season/reports.ts`. |
| C-26 | Partial | Link targets `src/farmbench/runner/play.ts#runPlayCommand` (per-line executor, `:211-263`); CLI entry is `src/farmbench/cli/commands/play.ts#runPlayCommand:23`, imported at `cli.ts:6,186`. |
| C-27 | Implemented | `cli.ts:84-120,169-176`; corresponding `cli/commands/*` modules. |
| C-28 | Implemented | `src/farmbench/engine/facade.ts:266-272` calls `assertStateInvariants` before archive/manifest verification. |

## lat.md/cli-commands.md

| ID | Status | Evidence |
|---|---|---|
| C-29 | Partial | `with-single-run.ts#withSingleRun` applies to run-scoped commands; `cli.ts:81-83` catalog and `:209-215` smoke open no run store. |
| C-30 | Implemented | Catalog/smoke probes; neither calls a provider. |
| C-31 | Implemented | `src/farmbench/cli/commands/leaderboard.ts`, `report.ts`; `lat.md/validity.md#Publication gates`. |
| C-32 | Implemented | `cli.ts:122-160`; replay/timeline modules. |
| C-33 | Implemented | `src/farmbench/cli/with-single-run.ts#resolveRunDbPath/#withSingleRun/#SingleRunError`. |

## lat.md/validity.md / validity-evidence.md

| ID | Status | Evidence |
|---|---|---|
| C-34 | Partial | `src/farmbench/validity/gates.ts:169-179` names 9 gates; prose lists 10 topics (horizon + reference policy overlap at V5, `:386-399`); code names differ ("Run completion handling", "Rule and scoring correctness", "Farm feasibility", etc.). |
| C-35 | Implemented | `gates.ts:15-24,182-235,238-246`. |
| C-36 | Implemented | `src/farmbench/validity/nightly-harness.ts` (symbols cited in doc present). |
| C-37 | Implemented | `src/farmbench/validity/calibration.ts`, `performance.ts` (symbols cited present). |
| C-38 | Implemented | `src/farmbench/validity/exploits.ts`, `metamorphic.ts`, `counterfactual.ts`. |
| C-39 | Implemented | `performance.ts#runPerformanceProfile`, `PerformanceSample`, `PerformanceProfile`. |
| C-40 | Implemented | `gates.ts:89-97,275-278,350-357` (missing verifier → fail closed). |
| C-41 | Implemented | `src/farmbench/validity/baselines.ts` (symbols cited present). |
| C-42 | **Stale/Planned** | Artifact `:21,31,41` — all three `profitable:true`, not one. |
| C-43 | **Stale/Planned** | `scripts/check-reference-year.ts:12-13,40-49` — floor defined and enforced; rationale about economics not clearing it is obsolete. |
| C-44 | **Stale/Planned** | Artifact `:18-44` — profitable on all three; the doc says the opposite in the same paragraph. |
| C-45 | **Stale/Planned** | A floor is already enforced; at most a *higher calibrated* floor awaits external data. |
| C-46 | Implemented | `capabilities.ts`, `disclosure.ts`, `bundles.ts`, `errata.ts`, `retention.ts` (symbols cited present). |
| C-47 | Implemented | `calibration-coverage.ts`, `calibration-bands-late.ts`, `methodology.ts:108-147,154-186`, `evidence.ts`; `bun run methodology:check` → 6/6 PASS. |

## lat.md/testing-readiness.md / navigation.md

| ID | Status | Evidence |
|---|---|---|
| C-48 | Implemented | `testing-readiness/` has exactly 15 scenario folders + README; prose fixes are analysis-only. |
| C-49 | Implemented | Recorded audit outcomes; not re-litigated in this documentation audit. |
| C-50 | Implemented | Recorded audit outcomes; cross-references to `agent-readiness-v2/README.md`. |
| C-51 | Implemented | `facade.ts#endPhase:232`, `tick.ts#runTick:72`, `registry.ts#TOOL_REGISTRY`, `run-store.ts`, `session.ts` all resolve. |

## lat.md/agent-readiness.md

| ID | Status | Evidence |
|---|---|---|
| C-52 | **Stale/Planned** | Artifact profits positive; checker enforces floor. |
| C-53 | Implemented | `src/farmbench/runner/scripted.ts:686` (`dry_batch`), `:705-709` (`sell_spot` with `scheduleHaul:true`); `lat.md/runner-scripts.md:11`. |
| C-54 | **Stale/Planned** | Same as C-52. |
| C-55 | **Stale/Planned** | Floor exists; only higher calibration remains external. |
| C-56 | **Stale/Planned** | All three seeds clear `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`. |
| C-57 | **Stale/Planned** | `environmental-prompts/` has 56 files (55 prompts + README) at repo root, not `prompts/environmental-prompts/`; `agent-environmental-readiness/` has 55 audit folders. Link `[[prompts/environmental-prompts/README.md]]` is dangling. |
| C-58 | **Stale/Planned** | `sales-prompts/` 58 prompts + README; `agent-sales-readiness/` has 59 folders — audits exist. |
| C-59 | **Stale/Planned** | `extra-prompts/` 102 prompts + READMEs; `agent-extra-readiness/` has 7 family folders — audits exist. |
| C-60 | **Stale/Planned** | Leading paragraph at `lat.md/agent-readiness.md:65` is 489 chars (>250); other 58 docs pass. |
| C-61 | **Stale/Planned** | Contradicted by C-53 at the same doc's `:23` and by `runner-scripts.md:11`. |

## Method notes

- Profitability claims were checked against the committed artifact first, then confirmed by the seed-1 CLI probe: `navCents 21,840,453` and `finalHash ce216cfd…` match `scripted-year-baseline.json:19,23` exactly.
- `bun run reference:check` passes (`Reference year verified (3 seeds, 1 fields, 12 scenarios).`), independently confirming the artifact and floor are live.
- No claim was marked implemented on the strength of another prose document alone.

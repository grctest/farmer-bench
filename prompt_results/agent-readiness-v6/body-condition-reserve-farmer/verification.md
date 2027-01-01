# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run; no `bun test` or full check chain was run.

## Evidence classes used

| Class | Use in this report |
|---|---|
| `source-verified` | All anchor, call-chain and behaviour claims below |
| `committed-artifact` | none used to establish current status |
| `runtime-probed` | none — probe not authorised |
| `historical` | only prior finding ids BC-01/BC-02/BC-03 |

## Source symbol anchors

Identifier occurrence counts are from `rg -c '\bSYMBOL\b' src/ --glob '*.ts'` on 2026-12-29.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 39 |
| `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` | yes | yes | yes | 15 |
| `src/farmbench/engine/livestock-depth.ts#bcsTrend` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth` | yes | yes | yes | 22 |
| `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDaysForHerd` | yes | yes | yes | 1 (declaration only, F-01) |
| `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` | yes | yes | yes | 25 |
| `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` | yes | yes | yes | 1 (declaration only, F-02) |
| `src/farmbench/engine/livestock-reserves.ts#hungerTierForShare` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-reserves.ts#thirstTierForShare` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-reserves.ts#conditionDrift` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock.ts#updateLivestock` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes | 7 |
| `src/farmbench/engine/forage.ts#setForageBudget` | yes | yes | yes | 3 |
| `src/farmbench/engine/forage.ts#forageCoverDays` | yes | yes | yes | 9 |
| `src/farmbench/engine/forage.ts#forageAlerts` | yes | yes | yes | 5 |
| `src/farmbench/engine/forage.ts#advanceForageNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | yes | yes | yes | 5 |
| `src/farmbench/engine/state/invariants-extra.ts#assertForageState` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |

## Additional zero-caller symbols found this pass

| Symbol | Occurrences | Finding |
|---|---|---|
| `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus` | 1 | F-03 |
| `src/farmbench/engine/livestock-reserves.ts#nutritionShareAlerts` | 1 | F-03 |
| `src/farmbench/engine/livestock-reserves.ts#publishedReserveStatus` | 1 | F-10 |

## Source files cited

`src/farmbench/engine/forage.ts`, `engine/ledger.ts`, `engine/livestock-constants.ts`, `engine/livestock-depth.ts`, `engine/livestock-nutrition.ts`, `engine/livestock-reserves.ts`, `engine/livestock-sale-gate.ts`, `engine/livestock-tick-helpers.ts`, `engine/livestock-tick.ts`, `engine/livestock-welfare.ts`, `engine/livestock.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants-livestock.ts`, `engine/systems.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/input-schema-fallbacks.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock-depth.ts`, `tools/livestock/registry-livestock.ts`, `tools/registry-types.ts`, `tools/registry-work-order-forage.ts`, `tools/registry.ts`, `tools/registry/animal-care.ts`, `tools/registry/foundation.ts` — all present.

## lat.md references

All non-test Markdown directly under `lat.md/` was consulted, plus root `README.md` and `CHANGELOG.md`. Key references resolved:

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Dispatcher and schema checks

| Check | Result | Evidence |
|---|---|---|
| `manage_livestock` provider schema reaches `tMinC`, `heatedWater`, `herdId`, `quantityL`, `lot` args | yes (via `fallbackArgKeysFor` + COMMON_TOOL_ARG_KEYS) | `source-verified` |
| `track_condition` schema carries `herdId`/`herd_id`/`mode` | yes | `source-verified` |
| `herd_id` → `herdId` alias | yes (`TOOL_ARG_ALIASES`) | `source-verified` |
| `availableToolsForState` gates `manage_livestock`/`manage_water`/`track_condition` on a herd | yes | `source-verified` |
| `dry_run` accepted for livestock domain | yes (`DRY_RUN_DOMAINS`) | `source-verified` |
| `get_herd_status` detail pagination cap (≤ 25) | yes | `source-verified` |

## Runtime status

- Probe: **not run**. No operator authorisation for a fixed-seed public-dispatcher probe; no live model provider called; no `bun test` / full check chain executed.
- Therefore every runtime claim in the stage documents is a source-traced expectation, not an observed run.
- A fixed-seed probe, if later authorised, should use: seed `1`, ruleset `standard`, opening scenario standard, livestock detail `herd` (and `realism_v1` = `individual`), 365 days / 1,460 ticks, with the watched/neglected/frozen/under-fed comparisons from `07-profit.md`.

## Summary

- Anchors checked: 42 — all resolve to current files and exports.
- Zero-caller anchors: 2 cited (`reserveCoverageDaysForHerd`, `allocateSequentialShares`) + 3 additional (`herdDetailNutritionStatus`, `nutritionShareAlerts`, `publishedReserveStatus`).
- Unresolved lat.md references: 0.
- Overall verdict at audit time: source-verified audit preserved above; remediation status below.

## Remediation verification (2026-12-30)

All findings BC-02 and F-01..F-10 were implemented; zero-caller items now have live callers and all stated positive/negative regressions are covered by `tests/unit/agent-readiness-v6-body-condition-reserve.test.ts` (17 tests).

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-body-condition-reserve.test.ts` | 17 passed, 0 failed |
| `bun test tests/unit/w2-nutrition.test.ts tests/unit/agent-readiness-v6-body-condition-reserve.test.ts` | 23 passed, 1 failed (pre-existing unrelated `herdRationStatus` `tmr-ration` `rationComplete` assertion, not touched by this remediation) |
| `bun test tests/unit/engine/v3-livestock-fixes.test.ts` | 12 passed, 0 failed |
| `bun test tests/observation-alerts.test.ts` | 10 passed, 1 failed (pre-existing `speciesChoreProjection` enablingTool expectation, untouched path) |
| `bun test tests/unit/tools/v3-crossfile-livestock.test.ts tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts` | 11 passed, 1 failed (pre-existing pasture growth assertion `500 > 500`; drought reserve-alert assertion now green after the species-need fix) |
| `bun test tests/unit/w3-read-tools.test.ts tests/unit/engine/herd-value-and-cap-fixes.test.ts` | 27 passed, 0 failed |
| `bun test tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts` | 19 passed, 0 failed |
| `bun test tests/unit/engine/livestock-nutrition-water.test.ts tests/unit/entity-readiness/animals-broiler.test.ts` | 51 passed, 0 failed |
| `bun test tests/unit/engine/winter-cold-readiness.test.ts tests/unit/entity-readiness/animals-swine-consequences.test.ts` | 21 passed, 0 failed |
| `bun test tests/helper-wiring.test.ts tests/dairy-observation.test.ts` | 14 passed, 0 failed |
| `bun test tests/unit/engine/livestock-mitigation.test.ts` | 13 passed, 0 failed |
| `bun test tests/unit/w4-care.test.ts tests/unit/w3-observation.test.ts` | 20 passed, 1 failed (pre-existing `ACREAGE_SPOT_CHECK_FAILED` enabling-tool expectation, untouched path) |
| `bunx biome check` on all touched files | 0 errors, only pre-existing `noShadow` warnings |
| `lat check` | Ran after the `lat.md` edit; repo reports 249 pre-existing missing-section errors (none caused by the `nutrient-herd-detail.md` edit) |

Golden/reference artifacts: no golden/reference regeneration was run; none of the changed outputs are golden-tracked.

Runtime probe: still not run (no operator authorisation for a fixed-seed dispatcher run); all verification above is unit-level and source-level.


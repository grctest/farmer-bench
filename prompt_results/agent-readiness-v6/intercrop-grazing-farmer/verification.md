# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe was
run (no operator authorization for a probe was provided).

## Run metadata

| Item | Value | Evidence |
|---|---|---|
| Seed | `1` (intended; not executed) | prompt requirement |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening | `buildStartingState` — `F-001` 40 ac, `H-001` 60 layers, $100,000 cash | `src/farmbench/engine/scenario.ts` |
| Active domains | `farm`, `livestock`, `machinery`, `storage` | `src/farmbench/engine/active-domains.ts#activeDomains` |
| Horizon | 365 days (year 0, day 1..365) | `src/farmbench/engine/clock.ts#initialClock`, `#clockAtTick` |

## Design docs read first

All non-test Markdown directly under `lat.md/` was consulted; the ones with material bearing on
this seam were read in depth: `crops.md`, `livestock-systems.md`, `livestock.md`,
`nutrient-herd-detail.md`, `environmental-systems.md`, `finance.md`, `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`, plus root
`README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**`
were not consulted.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live wiring checked |
|---|---|---|---|---|
| `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` | yes | yes | yes | imported into `TOOL_REGISTRY` (`registry.ts` line 64/161) |
| `src/farmbench/engine/intercropping.ts#plantIntercrop` | yes | yes | yes | called by tool handler |
| `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | yes | yes | yes | called by tool handler |
| `src/farmbench/engine/intercropping.ts#terminateIntercrop` | yes | yes | yes | called by tool handler + `applyFieldOperationCompletion` |
| `src/farmbench/engine/intercropping.ts#coverTerminationReady` | yes | yes | yes | called by `get_intercrop_status`, `enterpriseAlerts`, `profit-opportunities` |
| `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES` | yes | yes | yes | read by observations and terminate/grazing |
| `src/farmbench/engine/intercropping.ts#intercropFactor` | yes | yes | yes | called by `agronomy.ts` and `get_intercrop_status` |
| `src/farmbench/engine/intercropping.ts#intercropAlerts` | yes | yes | yes | merged in `observe-views.ts`, counted in status |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | in `createStandardSystems` fixed scan 10 |
| `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` | yes | yes | yes | used by `grazeCoverCrop` rest gate |
| `src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM` | yes | yes | yes | used by `grazePaddock` |
| `src/farmbench/engine/grazing.ts#checkRotation` | yes | yes | yes | called by `grazeCoverCrop` |
| `src/farmbench/engine/grazing.ts#grazePaddock` | yes | yes | yes | called by `grazeCoverCrop` |
| `src/farmbench/engine/grazing.ts#restPaddockGrowth` | yes | yes | yes | called by `coverPaddockFor` |
| `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY` | yes | yes | yes | used by `decayParasiteLoad` in rest |
| `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa` | yes | yes | yes | called by `livestock.ts`; `paddockGrowthKgHa` mirrors it |
| `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa` | yes | yes | yes | called by `livestock-tick.ts` and observe views |
| `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty` | yes | yes | yes | called by `livestock-tick.ts`/observe |
| `src/farmbench/engine/grazing.ts#manureHandlingEconomics` | yes | yes | yes | live caller in paid-manure removal (`tools/livestock/registry-livestock.ts`) |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | yes | called by `reserveQualityReport` etc. |
| `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` | yes | yes | yes | alias of `allocateProportionalShares`; no direct caller |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | called from `livestock.ts` tick |
| `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` | yes | yes | yes | called by `applyCoverTermination` (whole-field cover branch) |
| `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc` | yes | yes | yes | called only inside `cornNitrogenRecommendation`; no persisted-intercrop input |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | called by `createAgronomySystem` for standing stands |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | public observation path |
| `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | yes | yes | yes | called by `buildObservation`; does **not** emit `cover_ready` (emitter is `enterpriseAlerts`) |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | normalizes all alert hints |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | used by `pay` and settlement |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | adds `feedReserveValueCents` to inventory bucket |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | called by dispatcher after each call and tick |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | yes | used by runoff/observe |
| `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` | yes | yes | yes | used by agronomy/observe |
| `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | advisory readout |
| `src/farmbench/engine/soil.ts#runoffForField` | yes | yes | yes | used by agronomy-field-weather/automation |

## Source files inspected

- `src/farmbench/engine/intercropping.ts` (full)
- `src/farmbench/tools/registry/intercropping.ts` (full)
- `src/farmbench/tools/registry.ts` (registry, schema, availability)
- `src/farmbench/tools/registry-types.ts` (arg normalization)
- `src/farmbench/tools/input-schema-fallbacks.ts` (generated schema/keys)
- `src/farmbench/tools/registry/observability.ts` (`get_field_status`)
- `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`)
- `src/farmbench/engine/grazing.ts` (grazePaddock, checkRotation, restPaddockGrowth, manureHandlingEconomics)
- `src/farmbench/engine/housing-grazing.ts` (growth/stocking)
- `src/farmbench/engine/livestock-reserves.ts`, `livestock-tick.ts`, `livestock.ts`, `livestock-tick-helpers.ts`
- `src/farmbench/engine/agronomy.ts`, `crop-operations.ts`, `crop-nutrients.ts`, `soil.ts`, `nutrient-recommendations.ts`, `phenology.ts`, `yield.ts`
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`
- `src/farmbench/engine/ledger.ts`, `scoring.ts`, `state/invariants-extra.ts`, `manure-storage.ts`
- `src/farmbench/engine/active-domains.ts`, `run-config.ts`, `scenario.ts`, `clock.ts`, `profit-opportunities.ts`
- `src/farmbench/runner/dispatcher.ts`, `tool-validation.ts`
- Unit tests read only for intent: `tests/unit/engine/intercropping.test.ts` (not evidence of current runtime).

## Commands / checks performed

- `rg` enumeration and raw reads of the anchors above (source-verified).
- Node one-liners to read `animals.json` feed/water/manure rates and `input-schema-fallbacks.json`
  generated tool keys (source-verified; no state mutation).
- No `bun test`, no `bun run check`, no provider run and no dispatcher probe were executed.

## Runtime claims explicitly NOT made

- No claim that the dispatcher path succeeds end-to-end at seed 1.
- No claim that a 365-day run reaches terminal state without harness faults.
- No claim of persona profitability — the nominal positive source arithmetic is attributed to
  F-60-01 and is not economic evidence.
- The only arithmetic conclusions drawn are source-verified impossibilities/magnitudes
  (e.g. `rainMm: 0` implies `paddockGrowthKgHa` = 0; `feedReserveValueCents` is in the NAV inventory
  bucket), not runtime-success claims.

## Summary

- Anchors checked: 35; missing: 0; unexported: 0.
- `allocateSequentialShares` has no direct caller (alias only) — Low documentation drift.
- Prior report emitter note (`fieldDecisionProjection`) corrected: cover_ready lives in
  `enterpriseAlerts`.
- Reliability of conclusions: all material claims are `source-verified`; no runtime evidence.


---

# Remediation verification (2026-12-31)

Targeted verification after implementing F-60-01..F-60-14. No full suite, directory
sweep, repo-wide type check, build, benchmark or golden regeneration was run.

## Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/intercropping.test.ts` | **PASS** — 17 pass, 0 fail (81 expectations) |
| `timeout 180 bun test tests/unit/entity-readiness/crops-oats.test.ts` | OAT-02 test **PASS**; 4 unrelated pre-existing failures in OAT-01/05/06 (straw lot, aeration, population-band/frost) |
| `timeout 180 bun test tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts` | ruminant-grazing availability test **PASS**; 1 unrelated pre-existing failure (N-1 processedKg rounding 90.718 vs 91) |
| `timeout 180 bun test tests/unit/engine/p2-observation-market-paths.test.ts` | observation/intercrop assertions **PASS**; 1 unrelated pre-existing failure (`marketReport` extra basis/settlementInput fields) |
| `timeout 180 bunx biome check --write <touched files>` | **PASS** — 0 errors; 19 warnings (pre-existing) |
| `timeout 180 lat check` | 278 pre-existing repo-wide errors (none introduced by `lat.md/crops.md` edit) |

## Touched source/test files checked

- `src/farmbench/engine/intercropping.ts`
- `src/farmbench/tools/registry/intercropping.ts`
- `src/farmbench/engine/state/field-state.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/tools/registry/observability.ts`
- `tests/unit/engine/intercropping.test.ts`
- `tests/unit/entity-readiness/crops-oats.test.ts`
- `tests/unit/engine/agent-readiness-p2-value-regenerative.test.ts`
- `lat.md/crops.md`

## Regression coverage by finding

- F-60-01: grazing total-kg feed/manure/labor bounds test.
- F-60-03: companion 30-day rest regrowth + second graze test.
- F-60-06: cover_mix agronomy depletion survival + single N credit composition test.
- F-60-05: terminate_intercrop unknown field / no-companion / active-companion test.
- F-60-07: alert enablingTool and ruminant availability test.
- F-60-08: biomass-scaled credit and once-per-year guard test.
- F-60-02: rye termination → corn N immobilization penalty test.
- F-60-04: status alerts array test.
- F-60-09: emergence vs mature competition factor test.
- F-60-10: termination response credit test.
- F-60-11: weather-aware graze path exercised in grazing regressions.
- F-60-12: replant ceiling reset + cover stand biomass preservation test.
- F-60-13: plant_intercrop / graze_cover_crop alert test.
- F-60-14: observation + get_field_status companion/forage test.

## Runtime claims

- Target seed `1` full 365-day dispatcher run was not executed in this remediation pass.
- The economic no-NAV-mint result is source + unit-test verified
  (`grazing scales feed/manure to total kg and bounds the credit`), not a full-season
  persona-profitability claim.

# Verification - corn-early entity readiness audit

## Method

Source-first audit of `corn_early` ("Corn (early hybrid)") against `prompts/plan-prompt/crops-02-corn-early.md`.

1. Read the prompt in full.
2. Read the design docs under `lat.md/` (non-test Markdown), `README.md` and `CHANGELOG.md` where relevant, grounding on `crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `invariants.md`, `state-model.md`, `state-seams.md`, `simulation.md`, `scoring.md`, `precision-agronomy.md`, `environmental-systems.md`, `enterprise-economics.md`, `design-decisions.md`, `engine-support.md`, `public-api.md`, `validity.md`, `validity-evidence.md`, `season-workflows.md`, `spatial-realism.md`, `compliance-trade.md`, `information-programs.md`, `persistence.md` and `glossary.md`.
3. Re-derived reality from source with `glob`/`grep`/`read`: `catalog/data/crops/corn_early.json`, `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`, `catalog/varieties.ts`, `catalog/data/varieties/varieties.json`, `engine/varieties.ts`, `engine/phenology.ts`, `engine/agronomy.ts`, `engine/yield.ts`, `engine/timing-curves.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/crop-quality.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/market-sale-paths.ts`, `engine/elevator.ts`, `engine/markets.ts`, `engine/specialty-contracts.ts`, `engine/market-system.ts`, `engine/calibrated-finance.ts`, `engine/water-rights.ts`, `engine/weather.ts`, `engine/soil.ts`, `engine/soil-grading.ts`, `engine/nutrient-demand.ts`, `engine/crop-nutrients.ts`, `engine/fertilizer.ts`, `engine/tillage-policy.ts`, `engine/crop-operations.ts`, `tools/registry.ts`, `tools/registry/*.ts`, `tools/registry-work-order-*.ts`, `tools/work-order-planning.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `catalog/data/markets/markets.json`, `catalog/data/grain-handling.json`, `catalog/data/equipment.json`, `catalog/data/products/seed.json` and `catalog/data/products/fertilizer.json`.
4. Searched for a production caller of every named helper before treating it as a live loop.

The `lat` CLI is not installed, so it was not used and `lat check` was not run; no `lat.md` file was modified, so there is no graph change to validate. No source, test, catalog, config or `lat.md` file was modified.

## What was read

- All prompt-named `lat.md` documents above, in full where the file was short and at the cited sections where it was long.
- Out-of-scope domain docs (livestock, apiary, flowers, community, providers, runner-internals, persistence-formats, scripts/tooling) were not read in full because the prompt's scope guardrails exclude those enterprises except where `corn_early` directly depends on them; their relevant seams (apiary pollination factor, storage/persistence, provider dispatch) were read in source instead.
- `prompt_results/entity-readiness/crops/corn/README.md` was read as a prior-audit reference for finding IDs, not as evidence of current status.

## Evidence classes used

- **source-verified** - read directly in the current tree (all findings and stage matrices).
- **committed-artifact** - catalog JSON that ships in the repo (e.g. `equipment.json` corn header scope).
- **historical** - prompt text and prior-audit finding IDs (e.g. CE-03, CR-F01); never used to establish current status.
- **runtime-probed** - none.

## Claims not verified

- Any runtime behaviour of the dispatcher, scheduler, Night pass or sale path. The seven gate verdicts are source readings, not executions.
- Economic viability or profitability on any seed. The catalog arithmetic in stage 13 is an upper-bound calculation, not a run.
- Second-season durability of rotation, pathogen and weed pressure.
- That a `corn_early` lot actually earns the `ip_corn` premium in a session (source gates read, but no sale executed).
- That the 22% severe-moisture gate is reached by a real harvested lot in a real season.
- That the frost-escape margin actually saves a `corn_early` crop in a year where `corn` is killed.

## Runtime probes not performed

- No `bun test`, no full `check` chain, no live model provider, no `createSession`/`invokeTool` dispatcher probe, no fixed-seed 365-day run. None was authorised.

## Prior-audit items checked

| Item | Source status today |
|---|---|
| CE-02 inherited full-season corn planting slopes | Still open in the sense that `PLANTING_SLOPES.corn_early` exists as a second table; settlement uses the separate calibrated `corn_early` window (`timing-curves.ts:351-359`, `crop-completion.ts:817-833`). No regression found. |
| CE-03 provisional RMA profile contradicts the non-RMA claim | Still open - confirmed in current source (`calibrated-finance.ts:148-160`). Reported as F-03. |
| CE-04 -8-day maturity is a catalog GDD delta | Confirmed - 92 RM days and 1,150 GDD from the 1,250 catalog base (`varieties.ts:43-52`, `varieties.json:5-14`). |
| CE-05 `confidence: low` provenance | Still open - every `corn_early` provenance block is estimate/low (`corn_early.json:72-102`). |
| CR-F01 `applyCombineLoss` does not exist | **Stale** - `applyCombineLoss` exists at `machinery-system.ts:1449` and is consumed at `:669`; `combineLossFromSettings` (`harvest.ts:355`) remains the settings-loss helper. F-11 is invalidated in the enhancement pass. |
| Resolved note: `waterStressKyDiagnostics` reaches observation/view/tool paths | Confirmed (`agronomy.ts:189-200`, `observability.ts:902-914`). |
| Resolved note: caller-controlled sale pricing fixed by `settledLotPriceCents` | Confirmed (`market-sale-paths.ts:474-710`; `markets.ts:942-949`). |
| Resolved note: `MULCH_BONUS_CROPS` consumed | Confirmed, but at planting completion rather than at harvest as the note says (F-17). |
| Resolved note: grain handling resolves to the correct crop profile | Confirmed for harvest moisture (`crop-completion-harvest.ts:510-514`), wet clocks (`drying.ts:108`), elevator gate (`elevator.ts:482`) and spot sale (`markets-tool-sell-spot.ts:454-457`); not for `grainMoistureBandsForCrop`/`get_crop_guide` (F-05, F-16). |

## Uncertainty log

- The intent behind excluding `corn_early` from the co-op/direct/food-hub channel lists is unknown. The inconsistency with haul ranking is a defect either way (F-01); whether the fix is to add the crop or to narrow the ranking is a product decision.
- The intent behind the RMA profile is unknown. The code comment calls it a "provisional alias profile", which suggests a deliberate stopgap, but the prompt asserts non-RMA. Recorded as a contradiction, not a silent narrowing.
- Harvest-window enforcement for `corn_early` may be deliberately advisory (as for full-season corn). F-10 is filed as Low with that caveat.
- Whether `typical_final_stand_fraction` is meant to enter realized yield for all crops or only canola is unclear from the canola-only branch; the catalog publishes it for every crop, which is why F-04 is ranked Medium.

## Enhancement pass

Re-verification against the current tree on 2026-12-08. No runtime probe was authorised or performed; runtime behaviour remains "not re-probed".

- **What was re-verified:** F-01 through F-19. Eighteen are confirmed at their cited symbols or current owners; one is invalidated: F-11 (`applyCombineLoss` now exists at `machinery-system.ts:1449`, called at `:669`). The prior-audit row above was corrected accordingly.
- **New:** NEW-01 (Medium, source-verified) - `greenSnapFactor` (`timing-curves.ts:266`) still has no production caller, so the V8-V12 green-snap loss the prompt advertises cannot affect `corn_early`. Same root cause as corn CR-F01; the fix belongs in the shared agronomy helper.
- **What could not be re-verified:** any runtime outcome, dispatcher behaviour or profitability. No probe was authorised.
- **Queries used:** `grep corn_early` (markets.json), `grep REPLANT_TRIGGERS|hasReplantTriggerForCrop|replantTargetForCrop`, `grep RMA_CROP_PROFILES|FINAL_PLANTING_DAYS`, `grep finalStandFraction|typical_final_stand_fraction`, `grep varietiesForCrop|rankVarietiesCanonical`, `grep sell_grain`, `grep applyPremiumMultiplier`, `grep advanceStandDayWithClimate`, `grep MULCH_BONUS_CROPS`, `grep ROTATION_PATHOGEN_HOST_GROUPS`, `grep FROST_TENDER_CROPS|FROST_CROP_HARDINESS_C`, `grep fs25_reference_seed_rate`, `grep applyCombineLoss`, `grep greenSnapFactor`, plus direct reads around each hit (`timing-curves.ts:515-614`, `crop-zones.ts:1575-1619`, `crop-completion-harvest.ts:480-520`, `observability.ts:1700-1779`, `inputs.ts:235-269`, `agronomy.ts:1120-1179`, `:1300-1359`, `crop-quality.ts:1605-1644`, `:2578-2603`, `water-rights.ts:1163-1215`, `nutrient-demand.ts:150-170`, `crop-completion.ts:995-1056`, `registry-work-order-harvest.ts:315-374`).
- **Evidence classes:** source-verified for every disposition; committed-artifact where catalog JSON was read; none runtime-probed.

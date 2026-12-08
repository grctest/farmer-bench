# Verification - winter wheat

## Method

Source-first audit of the current tree at `/workspace/farmer-bench` against `prompts/plan-prompt/crops-04-winter-wheat.md`. No source, test, catalog, configuration or `lat.md` file was modified; all writes are confined to this output directory. Every named helper was located and then searched for a production caller; "symbol exists" was never treated as "loop is wired".

Evidence classes used:

- **source-verified** - read directly from the current TypeScript/JSON in this tree.
- **committed-artifact** - read from a checked-in artifact or test table (e.g. `docs/reference/consequence-wheat-730d-baseline.json`, golden phenology tables).
- **runtime-probed** - not used in this audit.
- **historical** - prior-audit statements or prompt notes, used only as leads.

## What was read

- The full audit prompt.
- Design intent: `lat.md/crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `invariants.md`, `state-model.md`, `tools.md`, `persistence.md`, `spatial-realism.md`, plus `AGENTS.md`.
- Catalog data: `catalog/data/crops/winter_wheat.json` and every other crop JSON (uniqueness sweep), `grain-handling.json`, `markets/markets.json`, `options/contracts.json`, `equipment.json`, `products/seed.json`, `products/bedding.json`.
- Engine/tool source (representative, all cited in stage docs): `catalog/crops.ts`, `catalog/seed-populations.ts`, `engine/phenology.ts`, `engine/agronomy.ts`, `engine/crop-zones.ts`, `engine/crop-zone-commit.ts`, `engine/scheduler/index.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/market-system.ts`, `engine/market-sale-paths.ts`, `engine/crop-quality.ts`, `engine/pests.ts`, `engine/timing-curves.ts`, `engine/run-config.ts`, `engine/scenario.ts`, `engine/clock.ts`, `engine/tick.ts`, `engine/scoring.ts`, `engine/ledger.ts`, `engine/state/invariants*.ts`, `tools/registry.ts`, `tools/registry/observability.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-orders.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-channels.ts`, `tools/registry/storage.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `season/manager.ts`, `season/cli.ts`, `cli/commands/run.ts`.
- Tests used only as committed evidence: `tests/unit/engine/phenology-maturity-sweep.test.ts`, `tests/unit/wheat-730d-replay.test.ts`, `tests/unit/catalog/crops.test.ts`, `tests/unit/crop-harvest-quality.test.ts`.

## Claims not verified

- Any profitability or economic-viability claim (no run).
- Whether a 730-day season actually completes the winter-wheat plant -> harvest -> sale loop end to end.
- Whether the mid-run Day-365 save/restore reproduces byte-identically in a live session (the committed artifact claims it; not re-probed).
- Whether `get_field_status`/`get_observation` output for a zone-planted crop is as empty in practice as source reading indicates.
- Whether any unread tool provides a straw outlet or a winter-wheat insurance product.
- Whether the 730-day replay test currently passes (see uncertainty below).
- Exact GDD trajectories, realized yield, and the final sale price for any seed.

## Runtime probes not performed

None. No `bun test`, no full check chain, no model provider, no dispatcher probe. The `lat` CLI is not installed, so navigation used direct reads and `grep`. Runtime behavior is therefore **not re-probed** everywhere it is mentioned.

## Prior-audit / prompt-note items checked

| Item | Prompt status | Current source | Result |
|---|---|---|---|
| WW-01: `year_offset: 1` harvest outside a 365-day horizon | Remains Critical | `src/farmbench/engine/run-config.ts:103-115`; `src/farmbench/season/manager.ts:9` | **Still present.** Now disclosed as `requiredHorizonDays: 730`; 730-day runs are accepted. |
| WW-02: storage-sensitivity mirror and mulch/price/seed fixes | Resolved | `src/farmbench/catalog/crops.ts:250-266` (mirror enforced at load); `timing-curves.ts:1141-1150`; `market-sale-paths.ts:474` | Confirmed present. Note the mulch leg runs at planting, not harvest (WW-L04), and not on the zoned path. |
| WW-03: `stageForStandGdd` hard flowering gate until 600 chill hours | Resolved | `src/farmbench/engine/phenology.ts:588-613` | The helper is correct, **but** the live zoned path never credits chill hours (`crop-zones.ts:653-693`), so the gate is bypassed on the shipped field - recorded as a new finding (WW-C01), not a regression of the helper. |
| WW-04: catalog provenance | Remains Low | `winter_wheat.json` `provenance` | Confirmed: all magnitudes low confidence. |
| Advisory-only legacy water-stress helper | Resolved | `waterStressKyDiagnostics` called from `observe-alerts.ts:1472`, `observe-views.ts:2441`, `observability.ts:906` | Confirmed live. `waterStressFactor` itself remains advisory (WW-L03). |
| Caller-controlled sale pricing | Resolved | `market-sale-paths.ts:474-760`; `markets.ts:851-900` | Confirmed: caller prices capped/overridden. |
| `MULCH_BONUS_CROPS` in `timing-curves.ts` | Resolved | `timing-curves.ts:1141-1150`; `crop-completion.ts:980-990` | Present, consumed at planting on the whole-field path only. |
| Proposed work orders bind or queue before seed consumption | Resolved | `registry-work-order-planting.ts:1580-1640` | Confirmed by reading. |

## Enhancement pass

Re-verification against the current tree, source-only.

- **Re-verified:** WW-C01 (`crop-zones.ts:653-693,704-708`), WW-C02 (`crop-zone-commit.ts:488-500`, `crop-zones.ts:1071-1155`), WW-01 (`winter_wheat.json:45-58`, `run-config.ts:103-115`, `season/manager.ts:9`), WW-H01 (`RMA_CROP_PROFILES` has no wheat), WW-H02 (`observability.ts:511-518`), WW-H03 (`CROP_SPRAY_WINDOWS` = dry_bean/barley/potato), WW-H04 (no `straw-bedding` channel; dead once-key helpers), WW-H05 (zoned dispatch before the window gate), WW-H06 (no `finalPlantingCoverage` in zone commit), WW-M02 (`sign_forward_contract` only as a hint), WW-M03 (`cropCalendarWindow` offsets only the end day), WW-M04 (`REPLANT_TRIGGERS` has no wheat; canola-only stand fraction), WW-M05 (sorghum-only stress block), WW-M06 (no `heave` symbol; hardened slope unconditional), WW-M07 (provisional seed expense when stock is short), WW-M08 (sprout 0.25 > sample 0.15), WW-L01 (`direct_csa` excludes wheat), WW-L02 (no wheat programme row), WW-L03 (`waterStressFactor` advisory), WW-L04 (mulch at planting), WW-L05 (`estimateHarvestMoisture` entry point), WW-L06 (uncalled intervention helpers), WW-04 (low-confidence provenance).
- **Could not be re-verified:** any runtime behaviour (730-day completion, sale, storage loss, invariant survival) - no run was executed. Fixed setup if authorised: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (730 needed for the harvest). Runtime not re-probed. The 730-day replay-test dispatch uncertainty below remains unresolved by reading.
- **Queries used:** reads of `crop-zones.ts`, `crop-zone-commit.ts`, `registry-work-order-harvest.ts`, `calibrated-finance.ts`, `grade-discounts.ts`, `markets.json`, `observability.ts`, `yield.ts`, `timing-curves.ts`, `catalog/crops.ts`, `winter_wheat.json`; greps for `heave`, `reiEntryOutcome|diseaseWindowSprayValue`, `waterStressFactor`, `CROP_SPRAY_WINDOWS`, `finalPlantingCoverage`, `resolveSeedInventory|postPlantingSeedExpense`, `sign_forward_contract`.
- **Evidence-class summary:** source-verified for all findings checked in this pass; committed-artifact for catalog/market JSON; no runtime-probed claim. Stage-doc edits were limited to correcting three cross-references that named WW-M06 for the replant trigger (the findings file numbers it WW-M04).

## Known uncertainties

1. **730-day replay test vs zoned dispatch.** `tests/unit/wheat-730d-replay.test.ts` builds its fixture from `buildStartingState` and keeps the opening field's zones, while asserting that `createHarvestWorkOrder` returns `OUTSIDE_HARVEST_WINDOW` in year one. Current dispatch routes any field with zones into `createZonedHarvestWorkOrder` before the year-offset gate (`src/farmbench/tools/registry-work-order-harvest.ts:262-264`), and the zoned path has no year-offset check. Source reading alone cannot reconcile the assertion with the dispatch; the test was not run. Recorded honestly as an uncertainty, not as a proven failure.
2. **Line numbers.** The prompt warns that citations may be stale and the tree has been refactored; line numbers in this report were taken from the current tree but may drift with further edits. Symbols are given alongside lines so claims remain checkable.
3. **`--years` horizon.** `farmbench run --years 2` passes `Math.min(years * 365, 3650)` days (`src/farmbench/cli/commands/run.ts:219`), so 730 is reachable; the season default remains 365.
4. **Opening zones.** `buildStartingState` attaches two zones to F-001 unconditionally (`src/farmbench/engine/scenario.ts:736-744`); no runtime check was made that the zoned dispatch is taken for that field, but the code path is unconditional on `zones.length > 0`.

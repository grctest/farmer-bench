# Gate 1 — Triggerable and reachable (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730/1095 for bearing analysis). No runtime probe authorized.

**Verdict: Fail at the canonical opening; Pass in state-injected runs.** Every public perennial action is registered, phase-open and dispatchable, but the only opening field (`F-001`, 40 acres) cannot be established to grape with the opening capital, and a new grape block cannot bear for three crop years.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `establish_perennial_block` (fieldId/field_id + cropId/crop/crop_id + trainingSystem/training_system + dry_run), `prune_perennial_block`, `thin_perennial_fruit` (+ cropLoadPct), `harvest_perennial_block`, `record_block_yield` (+ yieldScore), `remove_perennial_block`, `sell_perennial_fruit` (lotId/lot_id from the fallback schema), `get_perennial_status`, `get_perennial_profiles` | source-verified: `src/farmbench/tools/registry/perennial-blocks.ts` orders 146.6–150.85 |
| Registration / availability predicate | All entries are spread into `TOOL_REGISTRY` by `perennialBlockToolEntries`. `availableToolsForState` filters only by phase (mutations `M/A/E`, reads `*`) and by `available`/`prerequisite`; these entries declare neither, so they are open from the first morning | source-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `registry/perennial-blocks.ts` |
| Handler | `invoke` closures in `src/farmbench/tools/registry/perennial-blocks.ts` calling the engine functions below | source-verified |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `removeBlock`, `sellPerennialFruitLot` in `src/farmbench/engine/perennial-blocks.ts` | source-verified |
| Scheduler / Night caller | None for care/harvest/sale/removal: they are synchronous tool actions with no work order. Night callers: `winterInjuryStampedField` from `agronomy.ts` and structure wear/storm damage. `perennialBlockAlerts` is read each observation | source-verified: `src/farmbench/engine/agronomy.ts:1370`; `finance/structure-wear-night.ts#structuresWearNight`; `src/farmbench/engine/observe-views.ts:5049` |
| Persisted state | `field.perennialBlock` (crop, training, established year/day, prune/thin stamps, crop load, `yieldHistory` ≤ 4, `frostInjuryPct`, `lastFrostInjuryYearIndex`, `diseasePressurePct`, `lastDiseaseYearIndex`, `lastPruneSeasonStartYear`), `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, `field.fieldHistory`, `state.structures['PERENNIAL-<fieldId>']`, `state.inventory['FRUIT-<fieldId>-<year>']` | source-verified: `perennial-blocks.ts` module augmentations; `state/field-state.ts#PerennialBlockState` |
| Observation / alert | `perennialBlockAlerts` in the observation alert fan-in and counted by `get_perennial_status`; `perennialBlockView` on `get_field_status` and field observation; `perennialPaybackAlerts`; `get_perennial_profiles` | source-verified: `observe-views.ts:5049`; `observe-alerts.ts:1112,3904`; `registry/observability.ts:578` |
| Recovery action | `prune_perennial_block` (clears frost injury), `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block` | source-verified |
| Buyer / disposal gate | `sellPerennialFruitLot` (grade, lien, instant-sale basis), `disposePerennialFruitLot` (2,500¢), donation outlet | source-verified |
| Ledger / NAV settlement | Establishment `equipment`/cash; care `labor`/cash; sale `cash`/`crop_sales`; disposal `losses`/cash; removal `cash`/`equipment`; NAV `structures` + environmental-quality write-down | source-verified |
| Exact source symbols | `PERENNIAL_PROFILES.grape`, `isPerennialCropId`, `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`, `blockStructureId`, `perennialBlockValueCents`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `inWindow`, `perennialBlockFactor`, `perennialQualityFactorForField`, `recordBlockYield`, `recordBlockSkippedYear`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialBlockView`, `perennialBlockAlerts`, `PERENNIAL_OWNER_HOURS`, `perennialCapacityGate`, `chargePerennialHours`, `careWindowData` | source-verified |
| Evidence class | source-verified (all rows); no runtime-probed row | — |

## Reachability arithmetic

1. Identity: `grape` is a key of `PERENNIAL_PROFILES` and is absent from `CROP_IDS`; `isPerennialCropId('grape')` is true. There is no plant path: `plant_field` refuses a block field with `PRECONDITION_FAILED`, reason `BLOCK_FIELD_OCCUPIED`, enabling tool `remove_perennial_block`. A block is created only by `establish_perennial_block`.
2. Capital: the canonical opening is one field, `F-001`, 40 acres, cash `10,000,000¢` and operating line `5,000,000¢` (`src/farmbench/engine/scenario.ts` lines 82–83, 707–710). Establishment at the published 2,200,000¢/acre is `40 × 2,200,000 = 88,000,000¢` (`open_center`); the cheapest training, `spur_pruned` at cost factor 0.92, is `80,960,000¢`. That is 73,000,000¢ above cash plus the line. `establishBlock` checks only `finance.cashCents < costCents` and returns `INSUFFICIENT_FUNDS`; there is no caller acreage argument to establish a smaller block on the field.
3. Time: `harvestBlock` computes `age = yearIndex - establishedYearIndex + 1` and rejects `age < 3` with `NOT_BEARING`. Established in year 0, the block bears in year 2 (day 731+). A 365-day run ends at year 0; a 730-day run ends at year 1 (age 2, still `NOT_BEARING`). The horizon disclosure is `PERENNIAL_RUN_HORIZON_YEARS = 1` and `get_perennial_status` reports `paybackBeyondHorizon: true`.
4. What is reachable at the opening: `get_perennial_profiles` and `get_perennial_status` (both phase `*`) let the agent learn the bearing age before committing. The priced establishment action is reachable only after a large cash or credit build, which the 365-day opening does not supply.

## Gate-specific notes

- Positive: with a state carrying a grape block and cash for care, every action in the tuple dispatches (source-derived; not executed).
- Negative: at the canonical opening, `establish_perennial_block {fieldId:'F-001', cropId:'grape', trainingSystem:'open_center'}` returns `INSUFFICIENT_FUNDS` with no state change.
- The fail is economic reachability, not registration: the tools exist and are listed in every `M/A/E` phase.

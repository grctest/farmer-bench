# Verification (`cherry`)

No runtime probe was authorized. No tests, lint, typecheck, `lat check`, full check chains, or providers were run. Runtime behaviour is not re-probed.

## Source checks

Read the prompt file, the shared consequence contract, every non-test Markdown file directly under `lat.md`, root `README.md` and `CHANGELOG.md`, `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/tools/registry/perennial-blocks.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, and `src/farmbench/engine/crop-quality.ts`. Every cited `src/...#symbol` was verified by read or search before citation.

## Symbols verified

`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`; `#PerennialCropId`; `#isPerennialCropId`; `#isTrainingSystem`; `#TRAINING_SYSTEMS`; `#TRAINING_SYSTEM_FACTORS`; `#establishBlock`; `#perennialBlockValueCents`; `#blockStructureId`; `#pruneBlock`; `#thinFruit`; `#applyBlockWork`; `#inWindow`; `#perennialBlockFactor`; `#perennialQualityFactorForField`; `#recordBlockYield`; `#harvestBlock`; `#sellPerennialFruitLot`; `#removeBlock`; `#lienSaleGuard`; `#perennialBlockView`; `#perennialBlockAlerts`; `#MAX_BLOCK_YIELD_HISTORY`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`; `#perennialCapacityGate`; `#chargePerennialHours`; `#careWindowData`; `#PERENNIAL_OWNER_HOURS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/scoring.ts#forcedLiquidationNav`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/finance/household-night.ts#structuresWearNight`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`; `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`.

## Year-boundary and replay assertions

Care stamps, yield history of at most four records, block age, structure condition and resale, and unharvested status must survive the day 365 and day 730 boundaries with no silent reset. Duplicate care calls, duplicate harvest, sale retry, removal retry, and replay must not double-post ledger lines, lot removal, salvage, or NAV. Juvenile blocks remain non-bearing across the first boundary by design; no cherry sale exists inside a 365-day or a 730-day run by design; `get_perennial_status` must report `paybackBeyondHorizon` and `noMonetizationPath` rather than a fake harvest.

## Seed and ruleset identity

Seed 1, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; seeds 2 and 3 repeat the identity; 730 days for multi-year bearing, biennial, and removal claims; `realism_v1` where weather seams matter.

## Unverified items

Frost injury curve for `cherry`; disease transmission between blocks; fruit cold-chain decay; buyer quality refusal and disposal at weak outlets; skipped-harvest penalty design; multi-year economic payback without a runtime probe.

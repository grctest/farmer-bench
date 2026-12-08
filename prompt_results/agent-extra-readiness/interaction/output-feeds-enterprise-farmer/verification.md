# Verification

## What was verified

- Tool registration and handlers for `build_processing_line`,
  `process_value_added_batch`, `get_value_added_status`,
  `dispose_expired_finished_good` (tools/registry/value-added-processing.ts),
  `process_harvest_lot` (tools/registry/crop-animal-expansion.ts) and the
  diversified tools (tools/registry/diversification.ts).
- Source consumption through `consumeInventoryQuantity`, including unknown-lot,
  non-positive and over-draw rejection (engine/storage-logistics.ts:864-909).
- Mint-once guards: `processedFromLotId`/`sourceLotId` and the alias gate
  (engine/value-added-processing.ts:644-653, 837-856;
  engine/postharvest.ts:455-468).
- Zero-quantity removal and active-batch pruning (storage-logistics.ts:881-884;
  value-added-processing.ts:524-534).
- Night callers for processing and post-harvest ageing
  (engine/labor-system.ts:500-501).
- Sale gates: `finishedGoodSaleGate`, `gradedLotSaleGate`, `byproductSaleGate`
  wired into market tools (engine/market-system.ts:1414, 1476;
  tools/registry/market-channels.ts:787, 810).

## What was not verified

- No dispatcher probe, no `bun test`, no model provider and no lat CLI. The
  fixed-seed run was not executed, so dispatcher success is unproven.
- Economic calibration (prices and yields) was not assessed against markets.

## Queries run

- grep `processValueAddedBatch|processHarvestLot|applyDigestate|convertFieldToEnergy|consumeInventoryQuantity`
  over `src/farmbench`.
- grep `advanceProcessingNight|advancePostharvestNight` over `src/farmbench`.
- grep `finishedGoodSaleGate|gradedLotSaleGate|byproductSaleGate` over
  `src/farmbench`.
- File reads of the processing, post-harvest, diversified and storage modules
  and the value-added tool registry.

## Evidence summary

- `processValueAddedBatch` -> engine/value-added-processing.ts:619
- `processHarvestLot` -> engine/postharvest.ts:433
- `applyDigestate` -> engine/diversified-enterprises.ts:1219
- `convertFieldToEnergy` -> engine/diversified-enterprises.ts:571
- `consumeInventoryQuantity` -> engine/storage-logistics.ts:864
- Night ageing -> engine/labor-system.ts:500-501

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## Enhancement pass

Re-verified every finding against current source:

- 09-F3: `settleBiogasRevenue` (`engine/diversified-enterprises.ts:1131-1164`)
  and `applyDigestate` (`:1276-1295`); account types from `engine/ledger.ts:66,87,90`.
  Confirmed twice-expensed at account level, but the matching `other_income`
  credit leaves net income unchanged and NAV is not overstated - corrected
  Medium -> Low; the original fix is improved (it would double the inventory asset).
- 09-F1: `tools/registry/value-added-processing.ts:180-183` vs
  `engine/value-added-processing.ts:434-468` and sale refusal
  `tools/registry/markets.ts:203-214` - confirmed.
- 09-F2: `tools/registry/value-added-processing.ts:168-169` vs graded mints
  `engine/postharvest.ts:564-595` and `gradedLotPriceCentsPerKg`
  `engine/value-added-processing.ts:327-333` - confirmed.
- New: `processHarvestLot` trim-loss value is dropped from lot rows with no
  ledger loss (`engine/postharvest.ts:538-560, 597-633`), while the working
  capital covenant reads ledger inventory (`engine/lender.ts:935-939`) - NEW-01.

Could not re-verify: anything requiring a dispatcher run. No `bun test`, no
harness, no model provider and no lat CLI were run; runtime is marked not
re-probed.

Queries used: grep `finishedGoodPriceCentsPerKg|finishedGoodSaleGate|gradedLotSaleGate`
over `src/farmbench`; grep `weanedPremiumCentsFromLot`; grep
`accountBalanceCents\([^)]*'inventory'`; grep `DIGESTER_ANNUAL_REVENUE_CENTS|DIGESTATE_`;
reads of `engine/diversified-enterprises.ts`, `engine/value-added-processing.ts`,
`engine/postharvest.ts`, `engine/storage-logistics.ts`, `engine/ledger.ts`,
`tools/registry/value-added-processing.ts`, `tools/registry/diversification.ts`.

Evidence-class summary: 4 source-verified findings (3 original dispositions +
1 new); 0 committed-artifact, 0 runtime-probed, 0 historical; 0 invalidated,
0 superseded, 0 needs-runtime.

# Stage 2 — Cheap establishment (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Lowest-cost eligible seed is orderable; direct seeding is the same plant path as plugs; deposits and short fills are modeled.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| cheapest seed lots discoverable | `tools/registry/inputs.ts#inputsToolEntries`, `engine/input-market.ts#placeInputOrder` | source-verified | supported |
| deposit + short fill modeled | `engine/input-market.ts#seedOrderDepositCents`, `supplierOrderFill` | source-verified | supported |
| canonical seed units/rate | `catalog/schemas.ts#CROP_IDS`, `catalog/seed-populations.ts#seedRateSeedsPerAcre` | source-verified | supported |
| direct-seed plant path | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | supported |
| seed inventory requirement | `requireSeedInventoryForPlantOrder` gate on planting | source-verified | supported |
| skipping plugs is a real path | flower ids in `TRANSPLANT_CROPS` (`HI-04` fixed); direct seed uses the same work-order path without a transplant batch | source-verified | supported |

**Trace:** `invokeTool` → `inputsToolEntries` handler → `placeInputOrder` (deposit, fill, inventory) → ledger cash posting → observation of new seed lot. Planting work order binds field/acres and is activated/completed through `applyCropWorkOrderCompletion`; `assertHistoryAndGradedLots` and inventory invariants hold after the tick. No flower-specific low-input preset exists; the lowest-cost seed is chosen from generic catalog rows, which is sufficient for the min/max persona.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`. Historical stage analysis above is retained.

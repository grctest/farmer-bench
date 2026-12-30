# Stage 9 — Harvest execution and quality grading

**Outcome:** fully functional (source-verified).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Matched corn header (`corn_header_8row`, scope corn/corn_early/sorghum/sunflower) | source-verified | `catalog/data/equipment.json` (`corn_header_8row`); `engine/machinery.ts#headerCoversCrop`; `tools/registry-work-order-activation.ts` | pass |
| Combine classes class7 (350 bu) / class9 (420 bu) | source-verified | `catalog/data/equipment.json`; `engine/machinery.ts` | pass |
| Combine setting windows: concave 4–20 mm, fan 600–1200 rpm, ground speed ≤8 kph | source-verified | `engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `#combineRotorLossPct`, `#crackedGrainDockPct`; `tools/registry-work-order-harvest.ts#parseHarvestSettingFields` | pass |
| `checkMachineConfigure` validates capability/header crop scope | source-verified | `engine/machinery.ts#checkMachineConfigure`; `tools/registry-work-order-activation.ts` | pass |
| Header mismatch 18% loss + 5% dock requires explicit acknowledgement | source-verified | `engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT`, `#headerMismatchOutcome`; `engine/scheduler/machine-capability.ts`; `engine/crop-completion-harvest.ts` | pass |
| Rock ingestion 25,000 ¢ + 2 downtime days, set `outOfService`/`readyTick` | source-verified | `engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS`, `#rockIngestionOutcome`; `engine/crop-completion-harvest.ts` (`applyHarvestDowntime`) | pass |
| Combine loss is single-writer via `combineLossApplied` stamp | source-verified | `engine/harvest.ts#hasCombineLossApplied`; `engine/crop-completion-harvest.ts`; `engine/machinery-system.ts` | pass |
| `harvestToInventory` rejects cover crops, unpriced crops, applies forage factor, header mismatch, dockage; stamps engine identity | source-verified | `engine/harvest.ts#harvestToInventory`; `engine/crop-completion-harvest.ts` | pass |
| Integer bushels, 56 lb/bu test weight, severe moisture gate ~22%, grade persisted | source-verified | `engine/harvest.ts#harvestGrade`; `engine/elevator.ts#assertLotSaleable`; `crop-quality.ts#grainTestWeightBand`; `crops/corn.json`/grain-handling | pass |
| Harvest nutrient export reconciled against soil pool | source-verified | `engine/crop-completion-harvest.ts` (`settleCropNutrientsAtHarvest`) | pass |
| Rejected work rolls back rather than minting a lot | source-verified | `engine/crop-completion-harvest.ts` guards; `engine/state/invariants.ts#assertStateInvariants` | pass |

## End-to-end trace

- **Tool**: `harvest_field` (order 18, phase `*`), `manage_machinery
  action=configure_implement` (header/settings), `get_machinery_status`.
- **Handler**: `createHarvestWorkOrder` (registry-work-order-harvest.ts) validates maturity,
  trafficability, priced crop, header scope and combine settings; `applyHarvestCompletion`
  (crop-completion-harvest.ts) settles the lot.
- **Engine mutation**: combines `combineLossFromSettings` (rotor loss capped at 25%,
  cracked-grain dockage), calibration-overdue base rotor loss, header mismatch, rock
  ingestion, moisture/grade and nutrient export; `harvestToInventory` mints the lot.
- **Scheduler/Night**: scheduler binds a combine + corn header + operator; Night combine
  pass reads the `combineLossApplied` stamp so a second charge cannot occur.
- **Persisted state**: `InventoryLotState` (quantity, unit `bu`, grade, moisture,
  testWeightLbPerBu, valueCents, storageQuality, harvestReport, combineLossApplied);
  machinery `readyTick`/`outOfService` on rock damage.
- **Observation**: `get_field_status` explains yield limiters and quality split;
  `get_inventory` lists the lot with grade/moisture.
- **Ledger/NAV**: harvest costs (fuel, repairs, contractor) post; lot book value enters
  inventory and NAV.
- **Invariants**: lot quantity/grade invariants and `assertStateInvariants`.

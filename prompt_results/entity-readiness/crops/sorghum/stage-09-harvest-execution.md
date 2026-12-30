# Stage 9 — Harvest execution and quality grading

**Outcome:** fully functional (source-verified). A sorghum harvest needs a compatible
header, calibrated combine settings and passes the 18% severe gate; grade, dockage,
test weight and nutrient export are persisted, and the 110 bu/ac ceiling bounds the lot.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Corn header covers sorghum | source-verified | `catalog/data/equipment.json` `corn_header_8row.crop_scope` includes `sorghum`; `machinery.ts#headerCoversCrop` | pass |
| `checkMachineConfigure` gates combine | source-verified | `machinery.ts#checkMachineConfigure`; `registry-work-order-activation.ts` | pass |
| Concave/fan/speed windows | source-verified | `machinery.ts#COMBINE_SETTING_WINDOWS`, `#crackedGrainDockPct` | pass |
| `combineLossFromSettings` wired into completion | source-verified | `harvest.ts#combineLossFromSettings`; `crop-completion-harvest.ts` line ~1113 | pass |
| `headerMismatchOutcome` / `rockIngestionOutcome` wired | source-verified | `harvest.ts#headerMismatchOutcome`, `#rockIngestionOutcome`; activation/completion | pass |
| `applyCombineLoss` (Night machinery loss) | source-verified | `engine/machinery-system.ts` (local `applyCombineLoss`) | pass |
| Integer bushel quantities | source-verified | `harvest.ts#harvestToInventory`, `storage.ts` rounding | pass |
| 56 lb/bu test weight | source-verified | `units.ts`, `grain-handling.json`; `crop-quality.ts` (sorghum canonical test weight guard) | pass |
| 18% severe-moisture gate | source-verified | `elevator.ts` `elevatorMoistureDisposition`; `market-sale-paths.ts` severe gate; `markets-tool-sell-spot.ts` | pass |
| Grade and dockage persisted on the lot | source-verified | `harvest.ts#harvestGrade`; `harvestToInventory` (grade, testWeight, dockage) | pass |
| Nutrient export reconciled to soil pool | source-verified | `crop-nutrients.ts#settleCropNutrientsAtHarvest`; capped by available pool | pass |
| Rejected work rolls back (no minted lot) | source-verified | work-order activation refusal before completion; effect key idempotency | pass |
| 110 bu/ac ceiling bounds the lot | source-verified | `yield.ts#yieldPotential` (catalog yield ceiling) | pass |
| Header documented for sorghum accepted, not penalised | source-verified | `headerCoversCrop` accepts `sorghum` | pass |

## End-to-end trace

- **Tools**: `harvest_field`, `configure_machine`, `manage_harvest`.
- **Handler**: `registry-work-order-harvest.ts`, `crop-completion-harvest.ts`.
- **Engine mutation**: `combineLossFromSettings`, `harvestGrade`, `harvestToInventory`,
  nutrient export.
- **Scheduler/Night**: work order activation binds header/machine; `hasCombineLossApplied`
  prevents double charging.
- **Persisted state**: `InventoryLotState` (`quantity`, `moisturePct`, `grade`,
  `testWeightLbPerBu`, `dockageCents`, `storageQuality`), `FieldState.soil` nutrient pool.
- **Observation**: `manage_harvest` status; `get_field_status` explain block.
- **Ledger/NAV**: harvest costs; lot value into inventory/NAV.
- **Invariants**: `assertStateInvariants`, harvest summary reconcile.

## Findings

- No sorghum-specific harvest execution defect.

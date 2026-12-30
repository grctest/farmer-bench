# Gate 2 — Immediate and stateful

**Verdict: Functional (source-verified).** Every modelled omission/mismatch/rock/fire/spill
produces a persisted first mutation on a machine, order, lot, field, ledger or notice.

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `harvest_field`, `activate_work_order`, `configure_machine`, `calibrate_equipment`, `unload_grain`, `repair_machine`, `lay_up_machine`, `respond_to_incident`, `manage_storage`, `manage_shop`. Schemas declared in `field-work.ts`, `machinery-configure.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery.ts`, `emergency-response.ts`. |
| Handler | Same as gate 1. |
| Engine mutation (first write) | `applyHarvestCompletion` mints `L-<orderId>` via `harvestToInventory`, clears/replaces `field.cropStand`, stamps `combineLossApplied: true`, writes `harvestReport`, adds `harvestLog`/`harvestSummaries`; `applyHarvestDowntime` stamps `outOfService`/`readyTick`/`partsStatus`/`workshopJobId` on rock ingestion; `applyCombineLoss` truncates lot quantity/value and stamps `combineLossApplied`; `createMachinerySystem` writes `condition`, `engineHours`, `outOfService`, `readyTick`, `spill`, `laidUp`; `postHarvestLedger` debits `repairs`/credits `cash`; `settleMachineFireLoss` writes `losses`/`cash`. |
| Scheduler / Night caller | `createSchedulerSystem` completes the work order and calls `applyCropWorkOrderCompletion`; `createMachinerySystem` runs wear and the Night pass; `advanceIncidentsNight` (called from `labor-system.ts:563`) settles fire cleanups. |
| Persisted state | `field.cropStand`, `field.stoneLoad`, `field.stoneLoad` mutations by `stone_pick`; `inventory` lot fields (`quantity`, `valueCents`, `moisturePct`, `grade`, `combineLossApplied`, `harvestReport.stoneLoad/rotorLossPct/crackedGrainPct/dockageCentsPerBu/rockIngestionDowntimeDays`); `machinery.machines[]`; `ledger.postings[]`; `notices[]`. |
| Observation / alert | `get_machinery_status` reads the persisted machine; `maybeHarvest...` notices: `COMBINE_SETTINGS_LOSS`, `COMBINE_UNCALIBRATED`, `GRAIN_TANK_FULL`, `BIN_FULL`, `MACHINE_BREAKDOWN`, `MACHINE_FIRE`, `MACHINE_SPILL`; alerts in `environmentalReadinessAlerts` (cold start, condition service, laid-up, mud, lodging, stone). |
| Recovery action | `configure_machine`, `calibrate_equipment`, `unload_grain`, `repair_machine`, `stone_pick`, `lay_up_machine`, `manage_storage`/`dry_batch`, `sell_machine`. |
| Buyer / disposal gate | Lot settlement reads persisted lot truth (`settledLotPriceCents`, `effectiveGradeForLot`); `sell_machine` reads persisted condition/resale and refuses leased/in-use/liened. |
| Ledger / NAV settlement | Immediate `repairs`/`cash` for rock/stones; `losses`/`cash` for fire and spills; condition write recomputes `resaleValueCents` via `withRecomputedResale`, moving the machinery NAV bucket once. |
| Exact source symbol(s) | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#postHarvestLedger`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#applyHarvestDowntime`, `#rockIngestionOutcome`; `src/farmbench/engine/machinery.ts#withRecomputedResale`, `#applyMachineFireDamage`, `#recordMachineSpill`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyCombineLoss`, `#settleMachineFireLoss`, `#settleMachineSpills`. |
| Evidence class | `source-verified`; test evidence is `committed-artifact`. |

## Notes

- Header mismatch is refused before any mutation (`headerCompatibilityForCrop` → `IMPLEMENT_INCOMPATIBLE`);
  only `mismatchOverride: true` produces a first mutating write (18% loss in
  `harvestToInventory`, 5% dockage in per-unit value).
- `stone_pick` reduces `field.stoneLoad` by one (floor 0) on completion, which is the
  first stateful relief before harvest.

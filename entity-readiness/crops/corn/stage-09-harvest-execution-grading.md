# Stage 9 — Harvest execution and quality grading

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Header/combine gates,
settings loss, integer lots, test weight, severe-moisture gate, grade persistence, nutrient
export reconciliation and rollback are all live.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `corn_header_8row` scope corn/corn_early/sorghum/sunflower; `headerCoversCrop` gate | S | `scheduler/machine-capability.ts#56`; `machinery-configure.ts:125,402`; `registry-work-order-activation.ts:837` |
| `combine_class7` 350 bu / `class9` 420 bu; concave/fan/speed windows | S | `catalog/data/equipment.json`; `harvest.ts#COMBINE_SETTING_WINDOWS`; `lat.md/machinery-labor.md:11` |
| `combineRotorLossPct`/`crackedGrainDockPct` applied once | S | `machinery-system.ts:785-821`; guard `crop-completion.ts:1162` |
| `headerMismatchOutcome` 18% loss, `rockIngestionOutcome` 25,000¢ + 2 days | S | `harvest.ts#headerMismatchOutcome:432`; `machine-capability.ts:183`; `crop-completion.ts:1003-1018,1152-1162` |
| Integer bushels, 56 lb/bu, severe gate 22%, grade+dock persisted | S | `catalog/data/grain-handling.json` corn profile; `markets-tool-sell-spot.ts:297-326`; `engine/money.ts#assertNonNegativeInteger` |
| Nutrient export reconciled and capped at soil pool | S | `crop-nutrients.ts#settleCropNutrientsAtHarvest:290-338` |
| Rejected work rolls back / no lot mint | S | `runner/dispatcher.ts#invokeBatch`, `#invokeToolCore:881` |

## Full trace

- **Public tool / action + schema.** `harvest_field` / `create_work_order operation:harvest`
  / `check_machine_configure` / `activate_work_order` with `machineId`, `headerId`,
  `concaveMm`, `fanRpm`, `groundSpeedKph`, `rockTrapEngaged`, `lotId`; registered in
  `tools/registry.ts#TOOL_REGISTRY:380` via `registry-work-order-harvest.ts`,
  `machinery-configure.ts`, `registry-work-orders.ts`. Schemas via `#exportToolSchemas:586`;
  validation `tool-validation.ts#validateToolArgs:39`; aliases `registry-types.ts#normalizeToolArgKeys:276`.
- **Registration / availability predicate.** One entry per name (`registry.ts:432`);
  `availableToolsForState:498` requires capacity; header mismatch fails at order creation
  (`lat.md/CHANGELOG.md:31`), not at settlement.
- **Handler.** `tools/registry-work-order-activation.ts:837` re-checks `headerCoversCrop`;
  `machinery-configure.ts:125` validates pairing; `tools/registry-work-orders.ts:203-210`
  handles refusals. `crop-completion.ts#applyCropWorkOrderCompletion` computes
  `combineLossFromSettings:995`, `rockIngestionOutcome:1003`, applies downtime
  (`applyHarvestDowntime:1013-1018`) and calls `harvestToInventory:1152-1162` with
  `combineLossApplied:true`.
- **Engine mutation.** `harvest.ts#harvestToInventory:418` creates the graded lot with
  integer `quantity`, `moisturePct`, `grade`, `valueCents`, `unit:'bu'`;
  `crop-nutrients.ts#settleCropNutrientsAtHarvest:290` debits N/P/K bounded by
  `Math.max(0, soil.nutrientKgHa)` (`:325-338`). `machinery-system.ts:785-821` applies any
  extra rotor/dock loss once per lot under the `combineLossApplied` guard.
- **Scheduler / Night caller.** `engine/scheduler/index.ts#createSchedulerSystem` gates
  completion and posts fuel/wear; Night shrink and spoilage at `market-system.ts:293-369`
  and `crop-quality.ts#advanceStoredCropQuality:465`.
- **Persisted state + invariants.** `InventoryLotState` with `grade`, `moisturePct`,
  `combineLossApplied`, `storageStructureId` (`state/storage-state.ts`);
  `engine/money.ts#assertNonNegativeInteger` on quantities; `invariants.ts:89`.
- **Observation / alert.** `get_field_status` publishes `stoneLoad`, `compaction`,
  `predictedHarvestMoisture`; `buildObservation` surfaces breakdown recovery; settlement
  notices `COMBINE_SETTINGS_LOSS`, `SILO_HEATING` (`machinery-system.ts:809-821`,
  `market-system.ts:342-350`).
- **Ledger / NAV settlement.** Rock damage posts 25,000¢ to ledger via
  `crop-completion.ts`/`ledger.ts#postLedgerEntry:132`; graded lot value is priced by
  `settledLotPriceCents:108`; rejected work returns typed codes (`tool-codes.ts`) with
  no lot minted (`invokeBatch` rollback).
- **Exact symbols.** `harvest.ts:189,418,432`; `machine-capability.ts:56,183`;
  `crop-completion.ts:995,1003,1152-1162`; `machinery-system.ts:785-821`;
  `crop-nutrients.ts:290`; `markets-tool-sell-spot.ts:297-326`.

## Gate assessment

Exposed ✓ · Reachable ✓ (machine + header) · Executed ✓ · Effective ✓ ·
Observable+recoverable ✓ (specific rejection codes) · Settled+durable ✓ (lot + export
reconciled) · Repeatable+economical — not runtime-probed.

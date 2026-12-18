# Gate 2 - Immediate and stateful

Does the first material effect change persisted planter/seed/order/field/stand/inventory/
safety/liability state?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `activate_work_order`, `calibrate_equipment`, `clean_implement`, `repair_machine`, `sell_machine` **[source-verified]** |
| Registration/availability predicate | phase gate + `availableToolsForState`; `machineCapabilityVerdict`; `resolveFleetBinding` |
| Handler | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry` |
| Engine mutation | `engine/crop-completion.ts#applyPlantCompletion` (stand, seedQuality, field compaction, transplant/bonus spend); `engine/input-market.ts#consumeSeedInventoryForPlantOrder` (inventory + consumption marker); `tools/registry/machinery-logistics.ts#calibrateToolEntry` (`calibrationDays[kind]`); `#cleanImplementToolEntry` (`lastCleanoutDay/YearIndex`, `foulingPct: 0`, ledger) |
| Scheduler/Night caller | `engine/scheduler/index.ts#createSchedulerSystem` calls completion hooks when an order reaches `complete`; `engine/machinery-system.ts#createMachinerySystem` applies wear/breakdown/service |
| Persisted state | `FieldState.cropStand`, `field.compaction`, `field.weedSeedbank`, inventory lot quantities/values, `inputMarketSeedConsumption.workOrderIds`, `MachineState.calibrationDays`/`lastCleanout*`/`condition`/`engineHours`/`fuelTankL`, ledger postings |
| Observation/alert | `PLANTER_UNCALIBRATED`, `SERVICE_DUE`, `MACHINE_GROUNDED`, `SEED_INVENTORY_SHORTAGE`, field stand/stress readouts |
| Recovery action | recalibrate, repair, service, replant, buy seed |
| Buyer/disposal gate | harvested lot grade/price; planter resale/auction |
| Ledger/NAV settlement | seed posting at bind; fuel/repair/cleanout postings; growing-crop NAV |
| Exact source symbol | `engine/crop-completion.ts#applyPlantCompletion` |
| Evidence class | source-verified |

## First persisted mutation per asset

| Asset | First material mutation | Bounds / guard |
|---|---|---|
| `planter_8row` | `plant_field` bound order consumes seed and writes a `cropStand` at completion; wear writes condition/engineHours; calibration writes `calibrationDays.planter` | seed consumed once per `workOrderId`; wear capped 5 points/pass (`applyMachineWear`); stand requires `order.acres === field.acres` |
| `planter_16row` | same shared seams after acquisition; `buy_machine` writes a generated `machineId`, `fullConditionValueCents`, `purchaseCostCents`, delivery stamp | T2 qualification, 21 d lead, lead-exceeds-horizon refusal |
| `potato_planter_4row` | same, crop-scoped to potato | 28 d lead, `CROP_SCOPE_MISMATCH` otherwise |

## Gate-specific proof

- Planting completion writes the stand (`createCropStand`), spends `transplantBonusPct`/
  `transplantHealthPct`, writes `field.compaction` from `compactionAfterPass`, and advances
  weed seedbank for an unverified tender cleanout.
- Seed consumption is a persisted once-per-order marker, and the ledger posts the seed
  expense from the same consumed value.
- Calibration writes an absolute day ordinal; a missing record is overdue by construction.
- `clean_implement` immediately persists `lastCleanoutDay`, `lastCleanoutYearIndex` and
  `foulingPct: 0` and posts 2,500c to `repairs`/`cash`; that is its only persisted effect
  (see Gate 7).

**Verdict: Fully functional** for the core planting/wear/calibration mutations. Every named
first effect is persisted rather than a notice-only label.

# Gate 5 — Persistent

Requirement: wear, hours, calibration, seed debt, compaction, failed/thin stands and crop-year history survive their documented boundaries.

## Trace tuple

| Field | Boundary tested | Persistence mechanism | Evidence |
|---|---|---|---|
| `MachineState.engineHours`, `condition`, `lastServiceEngineHours` | tick → phase → day 365 → 730 | stamped in `MachineState`; `applyMachineWear` write; no year-rollover reset found in `machinery-system.ts`/`scenario.ts` | source-verified |
| `MachineState.calibrationDays[kind]` | day 365 boundary | stores absolute `dayOrdinal(year, day)`; `calibrationOverdue` compares against current ordinal; 365-day interval | source-verified |
| `FieldState.compaction` | year rollover | written by `compactionAfterPass`; no code zeroes it on rollover. `deepCompactionCarryover` (0.9/yr) exists only as an alert projection in `observe-alerts.ts`, not a state decay | source-verified |
| `FieldState.cropStand` (failed/thin, population) | next season / replant | stored on field; `plant_field` refuses while occupied (`FIELD_OCCUPIED`) and requires `REPLANT_REQUIRED` if failed | source-verified |
| Seed inventory / lot identity | year rollover | `InventoryLotState.quantity/valueCents` consumed once at planting; remaining lots persist; no automatic restore | source-verified |
| Contamination / seed debt | — | **not persisted** because no producer exists for `SeedLotState.contamination`; there is no seed-debt field (seed is expensed at purchase/planting) | source-verified |
| `lastCleanoutDay/Year`, `foulingPct` | year rollover | stored on machine; `implementFoulingPct` grows from `lastCleanoutDay` (after first clean) | source-verified |
| `laidUp`, `layUpThroughYearIndex` | next spring | `layUpThroughYearIndex = year + 1`; `layUpCoverActive` reads it; `unlay_machine`/`draw_machine_from_layup` clear | source-verified |
| Repair/shop records | next season | `RepairJobRecord` kept up to `MAX_REPAIR_JOBS`, completed rows trimmed oldest; `workshopJobId`, `readyTick` persist | source-verified |
| Liens / lease flags | year rollover | `programsState.applications` and `machine.leased` are state; `sell_machine` checks both | source-verified |
| Failed stand → next crop-year history | 730 days | `fieldHistory` entries written on completion; `unharvestedCarryoverFitnessFactor` reads prior year | source-verified |

## Per asset

All three planters use the same `MachineState` persistence. `planter_16row`/`potato_planter_4row` purchased instances remain in `state.machinery.machines` with generated `machineId` and inherit hash/snapshot durability.

## Gate result

**Partially functional** for implemented fields: no silent reset at 365/730 (compaction is intentionally immutable, not decayed), but the contamination state is never created, so its persistence cannot be verified. Reported as a gap, not claimed as passing.

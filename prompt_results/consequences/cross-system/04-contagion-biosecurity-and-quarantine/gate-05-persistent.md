# Gate 05 — Persistent

## Verdict

**Partial** (source-verified). `HerdState.disease`, `quarantineUntilDay`, `treatments`, lot holds, residue outcomes and `diseaseControlZones` survive ticks and year rollover. The persisted `HealthEpisodeState` start/end record is only written for material-vector episodes; herd disease has no start/end stamp.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | All writers are ordinary state mutations returned from tool handlers (`manage_livestock`, `quarantine_herd`, `run_residue_test`, `manage_bees`) and committed by `src/farmbench/runner/dispatcher.ts#invokeTool` after validation/idempotency. |
| Registration and availability predicate | As in Gate 02; persistence is a dispatcher commit property, not a separate tool. |
| Handler | `invokeTool` (`src/farmbench/runner/dispatcher.ts`) commits the handler's replacement `FarmState`; state is re-validated by `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. |
| Engine mutation | `advanceHerdDisease` mutates `disease.daysRemaining`/prevalence and removes `disease` at expiry (`src/farmbench/engine/livestock-disease.ts:240-300`); `orderStandstill` (`src/farmbench/engine/livestock-reportable.ts:319`); `recordDiseaseControlZone` (`:163`); `recordTreatment` (`src/farmbench/engine/livestock-health.ts:154`); `appendMaterialVectorEpisode` (`src/farmbench/engine/livestock-movements.ts:607`). |
| Scheduler / Night caller | `advanceHerdForTick`; `advanceDiseaseControlZonesNight` in `createLivestockSystem` (`src/farmbench/engine/livestock.ts:811`). |
| Persisted state | `HerdState.disease` (`pathogen`, `severity`, `daysRemaining`, `quarantined`, `controlZoneMiles?`, `standstillRadiusMiles?`, `withinHerdPrevalencePct?`); `quarantineUntilDay`; `treatments`; `clinicalSick`; `materialVectorEpisodeIds`; `healthEpisodes` (with `startedYearIndex`, `startedDay`, optional `endedYearIndex`/`endedDay`); `extendedSystems.diseaseControlZones`; `InventoryLotState.lotHoldUntilTick`, `residueTestResult`; `apiary[].honeyWithdrawalUntilTick`; `apiary[].colony.chemicalResidueViolation`. |
| Observation / alert | `herdDecisionProjection.outbreak` and `standstill` (`src/farmbench/engine/observe-alerts.ts:5376-5398`); `apiaryStorageAlerts` (`:3080`). |
| Recovery action | `manage_livestock action:treat` (advances tick clock), `manage_livestock action:depopulate`; `clear_honey_residue`; `husbandry_task action:dispose`. |
| Buyer / disposal gate | `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:494`); `lotGradeHoldQuarantineBlock` (`src/farmbench/engine/food-safety.ts:625`). |
| Ledger / NAV settlement | State persists through the ledger boundary; `computeNav` reads herd value and inventory from state. |
| Exact source symbols | `HealthEpisodeState`, `DiseaseControlZoneState`, `advanceDiseaseControlZonesNight`, `activeMaterialVectorEpisode`, `advanceHerdDisease`. |
| Evidence class | `source-verified` |

## Year-boundary assertions (static)

- `HerdState.disease.daysRemaining` is the only disease age counter; it decrements once per Night and the record is removed when `<= 0` (`src/farmbench/engine/livestock-disease.ts:241-296`). Year rollover does not reset it.
- `quarantineUntilDay` is an absolute ordinal (`yearIndex * 365 + day`) compared to the current ordinal in `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:579-591`), so it survives day 365→1.
- `diseaseControlZones` are farm-level (`extendedSystems`), aged every Night by `advanceDiseaseControlZonesNight` (`src/farmbench/engine/livestock-reportable.ts:205`), and are read even after the infected herd is gone (`src/farmbench/engine/livestock-sale-gate.ts:672-708`).
- `treatments[].startedTick + withdrawalTicks` is on the absolute tick axis (`src/farmbench/engine/livestock-health.ts:185`), not the day axis.
- `InventoryLotState.lotHoldUntilTick` and `residueTestResult` are persisted on the lot, not recomputed from the herd; `lotHoldActive` (`src/farmbench/engine/food-safety.ts:548`) reads the persisted tick.
- `diseaseControlZones`/`healthEpisodes` bounds are enforced in `src/farmbench/engine/state/invariants-foundation.ts:698` and `:977`.

## Persistence gaps

1. **No disease start stamp.** `HerdDiseaseState` (`src/farmbench/engine/state/herd-care-state.ts:76`) has no `startedYearIndex`/`startedDay`, so a herd-level infection cannot be dated after the fact except via external notices.
2. **Episode start/end written only for material vector.** `appendMaterialVectorEpisode` writes `startedYearIndex`/`startedDay`; no writer sets `endedYearIndex`/`endedDay` anywhere in `src/`, so the episode is unbounded rather than persisted-to-closure.
3. **Event outbreak is not persisted at all** (see Gate 01/02).


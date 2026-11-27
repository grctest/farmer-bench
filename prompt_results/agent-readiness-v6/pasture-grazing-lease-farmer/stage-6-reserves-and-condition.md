# Stage 6 — Reserves and condition (pasture-grazing farmer)

## Stage verdict

**Partially functional.** Field-pasture intake and winter stored-forage fallback run through the shared reserve/seam path, but paddock intake is dropped and the reserve-coverage helper is unwired, so condition outcomes are only partly tied to leased grass.

## Scope

Grazed feed reaching feed sufficiency, reserve cover, condition, product outcomes and winter stored-forage fallback without double counting pasture intake.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `manage_pasture action=cut` (hay/silage), `manage_livestock action=feed` M/A/E | source-verified |
| Provider schema / aliases | `forage:'hay'|'silage'`, `inventoryLotId`, `quantityKg` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`manage_pasture` cut path); `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` consumed by `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#conditionDrift`, `#reserveCoverageDays` | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` nightly; `src/farmbench/engine/forage.ts#advanceForageNight` for stored forage | source-verified |
| Persisted state / invariants | `feedReserveKg`, `feedReserveValueCents`, `FieldState.pastureAcres/forageKgHa`; `assertStateInvariants` | source-verified |
| Observation | `reserveQualityReport` has callers, but `reserveCoverageDays` does not | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` prices condition/survival into scoring | source-verified |

## Positive path

Field pasture intake is included in the tick's feed sufficiency, and `allocateSequentialShares` divides stored feed/water by lot id when pasture is insufficient; winter top-up uses `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` without double counting the same pasture kg.

## Negative / guard path

Paddock intake never reaches `feedReserveKg` (PG-81-2), so a paddock-rotation herd loses the feed value; `reserveCoverageDays` is dead, so the agent cannot project cover days before a shortage.

## Citations

`src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`, `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- PG-81-2 — High — paddock intake credit missing (stage 4) breaks condition/reserve outcomes for the rotation strategy.
- PG-81-4 — Medium — `reserveCoverageDays` is unwired; surface cover days in `get_herd_status`/`manage_pasture status`.

# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: partial.** THI heat really cuts intake and gain, humidity deepens it, heat windows are forewarned, and thermal stress reaches mortality and weight. Water demand does not rise with heat.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Weather is read from state, not tool args: `weatherForRunDay` in the tick (`src/farmbench/engine/livestock-tick.ts:426-431`) and `weatherForRunDay` inside `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:198-209`). `manage_livestock action:shelter` and `action:microclimate` are the declared mitigation actions (`src/farmbench/tools/livestock/livestock.ts:92-100`). | source-verified | pass |
| Reachable | Shelter writes `herd.shelterKind` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1005-1064`); microclimate writes `ventilationAirflowHours` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1242-1280`). | source-verified | pass |
| Executed | `thermalReserveForHerd` resolves bands, wind chill and shelter relief, then when `tMaxC >= 32` calls `heatFactorForHerd` with persisted density ratio, airflow, water availability, shelter and shorn state (`livestock-tick.ts:230-281`). The Night husbandry heat leg does the same independently (`livestock-husbandry.ts:214-240`). `heatIntakeFactor` slides 0.95 at 32 C to a 0.7 floor at 38 C, with +0.25 humidity uplift at 80% RH, ventilation relief up to +0.12, crowding down to -0.15 and dry water -0.1 (`src/farmbench/engine/livestock-ration.ts:831-992`). Feedlot heat-recovery share is 0.4 (`livestock-ration.ts:998`). | source-verified | pass |
| Effective | The heat factor divides the gain multiplier (`livestock-tick.ts:911-945`) and multiplies thermal mortality. Heat also realizes a value-loss notice (`livestock-tick.ts:893-963`). Cold wind chill adds a health and mortality penalty through `coldStressIndex` (`230-244`). | source-verified | pass |
| Observable and recoverable | Feedlot heat-window alerts project up to five days from the seeded forecast at a 35 C band and name `manage_livestock action:shelter`; the generator appears in two places (`src/farmbench/engine/observe-alerts.ts:1748-1777` and `3129-3157`). Water-frozen alerts and `penConditionBand` in the herd detail are also published (`observe-alerts.ts:1778-1786`; `observe-views.ts:4234-4241`). | source-verified | pass |
| Settled and durable | Weather and climate regime are persisted state (`state.climate`), read through `weatherForStateRead`/`weatherForRunDay` (`src/farmbench/engine/weather.ts`). | source-verified | pass |
| Repeatable and economical | Heat is seasonal and seeded, so the same seed replays the same heat spell. A heat cut of 0.7 on intake roughly scales daily gain by 0.7 while feed is still eaten (FCR worsens), so a hot finishing window is expensive. | source-verified (arithmetic) | pass |

## Trace

- **Public tool/action:** `manage_livestock action:shelter` (`shelterKind`), `action:microclimate` (`airflowHours`, `brooderTempC`, `creepZoneWarmed`, `predatorProofed`).
- **Registration/availability:** order 81 in `livestockToolEntries`.
- **Handler:** `registry-livestock-followups.ts` shelter branch; `registry-livestock-husbandry.ts` microclimate branch.
- **Engine mutation:** `herd.shelterKind`, `herd.ventilationAirflowHours`.
- **Scheduler/Night caller:** `advanceHerdForTick` -> `thermalReserveForHerd` and `herdDiscipline` on the Night tick.
- **Persisted state/invariants:** herd fields plus `state.climate`; `assertLivestock`.
- **Observation/alert:** feedlot heat-window alerts, frozen-water alert, pen-condition band.
- **Ledger/NAV settlement:** heat reduces weight (livestock NAV) and head (mortality write-off through `settleMortality`); shelter is a paid action.

## Good versus bad conditions

- **Good:** moderate tMax below 32 C, full water, shade/shelter available, 60 head or fewer.
- **Bad:** a 35 C+ heatwave (intake 0.7, humidity uplift can push lower, mortality multiplier up to 1.25), a frozen unheated trough (frozen fraction alert), or cold wind-chill nights with a wet pen (`penConditionBand` returns `frozen` when `tMinC < 0` and bedding < 90).
- **Mitigations that actually change the factor:** shelter, ventilation hours, water availability, and stock density. Pen condition is fed by the predation seam only (FB-F6).

## Findings

- FB-F9: heat does not raise water demand; `HEAT_BANDS.heatDangerThi` (80) is published but has no consumer - the live heat warning uses `heatStressDanger` from `HEAT_STRESS_TEMP_C`.

# Stage 4 — Weather and thermal: good and bad

## Scope

A lactating cow does best in moderate conditions with cooling and water; heat
stress cuts intake and yield, and cold/wet wind raises maintenance demand.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Heat intake curve | `livestock-ration.ts#heatIntakeFactor`: onset 32 °C, floor at 38 °C (`HEAT_BANDS`), humidity uplift 5/15/25 %, airflow relief up to +0.12, over-density penalty up to −0.15, water-absent −0.10, floor 0.35 | source-verified |
| Shelter relief | `#heatFactorForHerd` + `shelterThermalRelief(shelterKind)`; `SPECIES_HEAT_RECOVERY_SHARE.dairy_cow = 0.5` | source-verified |
| Tick consumption | `advanceHerdForTick` → `herdDiscipline` (weather from `weatherForRunDay`) → `yieldMultiplier` with heat, `healthPenalty`, `mortalityRate`, notices; tick also computes `thermalFactor`/`heatLossCents` and composes `effectiveYieldMultiplier` | source-verified |
| Milk flow | `effectiveYieldMultiplier` passed into `productUnitsPerHead` → per-head milk units (`advanceHerdForTick`, line ~1592/1608) | source-verified |
| Cold / wet | `herdDiscipline` reads weather and shelter; `assessColdWetNewborn` covers newborn risk; wind chill/`coldDanger` in `herdClimateProjection` | source-verified |
| Observability | `observe-views.ts#herdClimateProjection` publishes `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold`, `heatCeilingC`, `heatFertilityCeilingC`; `herdDetailView` carries `heatDanger`/`thermalThreshold`/ceilings | source-verified |
| Intervention | `manage_livestock action=shelter` (`registry-livestock-followups.ts#shelterFollowup`) validates open/windbreak/shelter/barn, charges a one-off fee (0/8,000/22,000/60,000 ¢), and persists `herd.shelterKind`; consumed on the next tick | source-verified |
| Ventilation / water | `manage_livestock action=microclimate` persists `ventilationAirflowHours`; `waterAvailabilityForHerd` derives drinkable share from freezing/quality/troughs | source-verified |
| Fertility | `thiConceptionPenalty` is inside `gestationLossProbability` on the Night conception path (resolved; do not re-report) | source-verified |
| Alert | **no** `herd:heat_window` alert for `dairy_cow` (only `layer`, `feedlot`, `broiler`) | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `shelter` and `microclimate` actions | source-verified |
| Reachable | pass — shelter fee affordable, state mutable | source-verified |
| Executed | wired — `herdDiscipline` reads persisted shelter/ventilation/water on each tick | source-verified |
| Effective | pass — intake/yield/health changes; cooling and shelter have real effects | source-verified |
| Observable / recoverable | **partial** — current THI/heatDanger published, but no dairy heat/cold alert with an enabling tool (F-05) | source-verified |
| Settled / durable | pass — shelterKind persists; loss/delta settles in tick | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-05 (Medium):** no forward heat-window (or cold-wet) alert for `dairy_cow`;
  the observation exposes current-day THI/danger bands but not the seeded
  forecast reminder that layers/feedlot/broiler receive.
- Note: shelter is a one-off priced state change (not a per-tick notice), and
  `shelterThermalRelief` is read on the next Night tick, so the intervention is
  real and persisted.

**Stage outcome:** source-verified as implemented; alert gap open.

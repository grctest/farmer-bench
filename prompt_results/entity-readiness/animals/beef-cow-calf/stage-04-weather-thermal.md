# Stage 4 — Weather and thermal conditions: good and bad

## Scope

THI heat stress affects conception, intake and gain; `buildObservation` should
warn the agent a heat window is coming; seasonality is real state.

## Trace

| Element | Evidence | Class |
|---|---|---|
| THI / heat bands | `livestock-ration.ts#heatIntakeFactor` and `heatFactorForHerd`; `observe-views.ts#herdClimateProjection` publishes `thi`, `heatDanger`, `thermalThreshold`, `heatCeilingC`. | source-verified |
| Intake effect | `livestock-tick.ts:260` → `heatFactorForHerd` when `tMaxC >= 32`; `herdDiscipline` folds the heat factor into `gainMultiplier` and `yieldMultiplier`; `advanceHerdForTick` applies it. | source-verified |
| Conception effect | `conceptionProbability` (`livestock-ration.ts:532`) multiplies by `heatFertilityFactor(tMaxC, rhPct)`; used by `breedLivestock` for natural and AI service. | source-verified |
| Early embryonic loss | `livestock-breeding.ts#thiConceptionPenalty` is added inside `gestationLossProbability`, which `advanceHerdGestation` calls with the day's `tMaxC`/`rhPct`; capped at 0.15. | source-verified |
| Cold/maintenance | `coldStressIndex` / wind-chill penalty in `advanceHerdForTick`; `winterRationForHousing` raises bedding and stored-forage demand in the cold season. | source-verified |
| Drought | `droughtActiveForState` raises water need (`LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`) and `droughtForageFactor`. | source-verified |
| Forecast alert | `observe-alerts.ts` emits `herd:heat_window` for `layer`, `feedlot`, and `broiler` only — **no branch for `beef_cow_calf`** (search of `observe-alerts.ts` heat-window sites). | source-verified |
| Current state visible | `herdClimateProjection` is shared by the herd block and the animals desk, so a current-day `heatDanger`/`thi` is visible for every herd. | source-verified |
| Seasonality | `weatherForRunDay` + `isPastureGrowingSeason` drive forage growth and winter ration switch; both are state the tick reads. | source-verified |

## Findings in this stage

- **F-02 (Medium)** — no forward-looking heat-window alert for a beef herd.
  Mechanism is live (intake, conception, embryonic loss) and current-day THI is
  observable, but the agent gets no advance notice of the ≥32 °C THI window as
  it does for layers, feedlot and broilers.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed | pass (`manage_livestock action=shelter`) | source-verified |
| Reachable | pass (weather is state-derived, never caller-supplied) | source-verified |
| Executed | pass (`advanceHerdForTick`, `advanceHerdGestation`) | source-verified |
| Effective | pass (intake, conception, loss chance) | source-verified |
| Observable / recoverable | partial (no beef heat window alert, F-02) | source-verified |
| Settled / durable | pass (per-day seeded weather) | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified; one Medium observability finding.


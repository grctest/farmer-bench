# Stage 4 — Weather and thermal conditions: good and bad

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_climate`, `get_weather_forecast`, `manage_work_windows` registered; forecasting is a read tool. |
| Reachable | PASS | Reads have no herd prerequisite; weather is generated from seed+day for every run. |
| Executed | PASS | `weatherForRunDay` feeds herd tick, `herdDiscipline`, `thermalBandsForDay`, `conceptionProbability`. |
| Effective | PASS (technical) | Heat cuts intake/gain, raises health penalty and lowers conception; drought cuts forage; cold wet hurts newborns. |
| Observable / recoverable | PASS | THI readout, heat-danger band, heat-dome armed/streak, forecast interval, cold-stress notice. |
| Settled / durable | PASS | Weather is deterministic per seed/day; climate regime persisted in `state.climate`. |
| Repeatable / economical | UNVERIFIED | No probe; a profitable seed does not prove herd-level weather resilience. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `get_climate` / forecast tools — `tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `tools/registry/clock.ts`; `get_observation` carries weather view. |
| Registration / availability | `TOOL_REGISTRY` — `tools/registry.ts:380-429`; `providerVisibleTools` — `:520-522`. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`. |
| Handler / source | `DailyWeather`, `dailyWeather`, `relativeHumidityForDay`, `weatherForRunDay` — `engine/weather.ts` (see `lat.md/weather.md:11`); regime — `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem`. |
| Engine mutation | `createLivestockSystem.run` computes one `runWx` per day — `engine/livestock.ts:366-373`; night pasture growth uses `runWx.precipMm` and `droughtForageFactor(drought)` — `:401-417`; `thermalReserveForHerd` calls `thermalBandsForDay`/wind chill/shelter relief — `engine/livestock-tick.ts:162-283`; heat intake multiplier — `engine/livestock-ration.ts#heatIntakeFactor:727-731`, used at `livestock-husbandry.ts:410-427`; fertility factor — `heatFertilityFactor:716-720`, used by `conceptionProbability:415-445`. |
| Scheduler / Night caller | `runTick` — `engine/tick.ts:80`; night-only disease/drought impacts — `livestock.ts:341-365`, `livestock-tick.ts:751-787`. |
| Persisted state + invariants | `state.climate`, `state.events`, `field.forageKgHa`; `validateDailyWeather` rejects out-of-range values (`weather.ts`, `lat.md/weather.md:11`). |
| Observation / alert | `heatStressIndex`, `heatStressDanger`, `heatStressThresholdForHumidity`, `heatDomeArmedForYear` — `engine/observe-views.ts:100-102`, `:1129-1188`, `:1606-1622`; forecast interval — `:1479-1503`; `COLD_STRESS_DANGER` notice — `livestock-tick.ts:224-236`. |
| Ledger / NAV | No direct weather posting; weather alters feed demand, mortality and NAV through herd value (`zone-observability.ts#livestockNavValueCents:304`) and growing-crop haircuts (out of scope). |

## Assessment of the prompt's specific questions

- **Daily temperature/humidity reach `heatIntakeFactor` and `advanceHerdForTick`?** Yes — `herdDiscipline` resolves weather itself (`livestock-husbandry.ts:183-193`) and multiplies `gainMultiplier`/`yieldMultiplier` by `heatIntakeFactor`; the tick also applies thermal health/mortality bands (`thermalBandsForDay:791-817`). `source-verified`.
- **Hot spell cuts intake and conception, raises early embryonic loss?** Intake and conception yes (`heatIntakeFactor`, `heatFertilityFactor`). "Early embryonic loss" is represented by `gestationLossProbability` (`livestock-breeding.ts:299-308`), which keys on condition/health/disease, **not directly on heat**; heat only lowers the chance of conception. `source-verified` — nuance worth recording.
- **`buildObservation` tells the agent a heat window is coming?** It publishes heat-dome armed state and hot-day streak (`observe-views.ts:1129-1188`) and a forecast interval (`:1479-1503`); no explicit "THI forecast" product, but THI is computed from today's weather (`:1606-1622`). `source-verified`.
- **Drought empties the hay budget?** `droughtForageFactor(drought)` cuts nightly pasture growth (`livestock.ts:412`) and `waterNeedPerHead` is multiplied by 1.5 under drought (`livestock-tick-helpers.ts:329`); winter top-up then draws hay/silage lots (`livestock-nutrition.ts:845-868`). `source-verified`.
- **Seasonality real state?** `isPastureGrowingSeason(cropYearDay)` gates winter ration switchover (`livestock-tick.ts:838-884`) and `winterRationForHousing` (`grazing.ts`). `source-verified`.

## Findings

- No Critical/High defect local to weather. The observable heat/fertility mechanics are genuinely wired.
- Economic consequence for cow-calf is **not verifiable** without a fixed-seed run; the published reference NAVs are `committed-artifact`.

## Regression scenarios

- Positive: a seeded 36 °C day → `heatIntakeFactor = 0.7`, `gainMultiplier` reduced, THI danger shown, and a `conceptionProbability` roll scaled by `heatFertilityFactor(36) ≈ 0.59`. (Proposed, source-derived arithmetic.)
- Negative: an out-of-range weather value is rejected by `validateDailyWeather`; a seeded drought day cuts pasture growth and raises water need, so an empty hay store yields `HERD_HUNGER_THIRST` rather than silent fullness. (Proposed.)

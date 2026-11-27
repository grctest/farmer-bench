# Stage 4 — Weather and thermal conditions (good and bad)

**Stage verdict: Partially functional.** Dry-bulb heat/cold stress is live in the tick and intake drops at ≥32 °C; humidity-derived THI is published in observation but does not reach the production heat path, and no forward heat-window alert names the pen.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| Seeded daily weather + humidity generated | source-verified | `src/farmbench/engine/weather.ts#dailyWeather`, `#relativeHumidityForDay` (see `lat.md/weather.md:10-17`) | — |
| `heatIntakeFactor` live in tick via `herdDiscipline` | source-verified | `src/farmbench/engine/livestock-husbandry.ts:410-421`; helper `livestock-ration.ts:727-731` (tMaxC only) | FL-05 |
| `thermalBandsForDay` consumes tMax/tMin | source-verified | `livestock-ration.ts:791-817`; called by `thermalReserveForHerd` `livestock-tick.ts:178-210` | FL-05 |
| THI in observation | source-verified | `src/farmbench/engine/observe-views.ts:1603-1626` (`heatStressIndex`, `heatStressDanger`, `thermalThreshold`) | — |
| THI reaches `heatIntakeFactor` | source-verified (absence) | `heatIntakeFactor(tMaxC: number)` single argument; `herdDiscipline` passes only `weather.tMaxC`; `heatStressIndex` used only in observe-views | FL-05 |
| Heat-window forecast alert for pen | source-verified (absence) | `observe-alerts.ts` has no herd heat-window alert; `get_weather_forecast` is a separate read tool | FL-09 |
| Thermal stress carries to carcass weight | source-verified | gain multiplier → `avgWeightKg` `livestock-tick.ts:416-426` → sale weight `tools/registry/markets.ts:1070-1077` | — |

## Full trace

- **Public tool / exact schema.** `get_observation` (`src/farmbench/tools/registry/observe.ts:263`) and `get_weather_forecast` (advanced-systems) are read tools. No write tool takes weather; `manage_livestock action:shelter {shelterKind}` (`livestock.ts:17`) is the mitigation lever.
- **Registration / availability.** All registered once in `TOOL_REGISTRY` (`tools/registry.ts:380`); phase `*`/`M/A/E` as declared.
- **Dispatcher path.** Read tools pass `validateToolArgs`/normalization; no handler mutation.
- **Handler.** No handler mutates weather; `createLivestockSystem.run` resolves `weatherForRunDay` once per tick (`livestock.ts:368-373`) and passes `runWx` into `advanceHerdForTick`.
- **Engine mutation.** `thermalReserveForHerd` `livestock-tick.ts:163-283` computes thermal mortality/health penalty, wind-chill relief, frozen-water fraction; `herdDiscipline` `livestock-husbandry.ts:406-427` applies `heatIntakeFactor` to gain/yield; `finalizeHerdTick` writes `avgWeightKg` and health `livestock-tick.ts:416-445`; notices `THERMAL_SHELTERED`, `COLD_STRESS_DANGER` `:211-236`.
- **Scheduler / Night caller.** `createLivestockSystem` in `systems.ts:184-186`; heat/cold penalties applied at night (`night` flag threaded through `herdDiscipline` and `thermalReserveForHerd`).
- **Persisted state + invariants.** `herd.healthPct`, `avgWeightKg`, `tickMortalityDebt`, `waterQuality.frozenFraction`, `shelterKind`, notices. Invariants keep health 0..100 and finite (`invariants.ts:910-915`).
- **Observation / alert.** `buildObservation` `Observation.herds[].thi/heatDanger/coldDanger/thermalThreshold` (`observe.ts:624-628`, built at `observe-views.ts:1603-1626`); no herd heat-window alert (FL-09).
- **Ledger / NAV.** No direct heat posting; effects reach NAV through lower `avgWeightKg` (lighter carcass at sale) and health-condition scoring adjustment (`scoring.ts:657-668`).
- **Exact symbols.** `heatIntakeFactor` `engine/livestock-ration.ts:727`; `thermalBandsForDay` `:791`; `advanceHerdForTick` `engine/livestock-tick.ts:536`; `herdDiscipline` `engine/livestock-husbandry.ts:~160`; `heatStressIndex` `engine/livestock-depth.ts:267`; Observe view `engine/observe-views.ts:1606`.
- **Evidence class:** source-verified (single-argument signature and observe-only usage prove the gap).

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Weather and shelter tools visible. |
| Reachable | Pass | Weather is exogenous state; shelter lever reachable. |
| Executed | Pass | Tick consumes dry-bulb weather every night. |
| Effective | Partial | Gain/health/water respond to tMax; humidity/THI ignored in production (FL-05). |
| Observable & recoverable | Partial | Same-day THI/heatDanger shown; no forward heat window (FL-09). |
| Settled & durable | Pass | Weight/health persist into sale. |
| Repeatable & economical | Pass (source) | Deterministic seed path; economics not probed. |

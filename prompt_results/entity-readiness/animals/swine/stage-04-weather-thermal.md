# Stage 4 — Weather and thermal

**Verdict: Mostly functional.** Persisted temperature/ventilation/density/water drive intake and welfare; notices published. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `heatIntakeFactor` uses tMax, humidity, airflow, density, water | `src/farmbench/engine/livestock-ration.ts:795-845` | source-verified |
| Thermal bands + humid uplift | `livestock-ration.ts:905-946` | source-verified |
| Shelter relief and density penalty | `livestock-ration.ts:861-889`, `:838-841` | source-verified |
| Weather required input at tick | `livestock-ration.ts:912-914` | source-verified |

## Full trace

- **Public tool / exact schema.** Persisted ventilation/water seams set by tools; no caller thermal label accepted by the tick.
- **Registration / availability.** Water/ventilation tools provider-visible.
- **Handler / engine mutation.** Hot conditions reduce intake factor, which flows to gain and health through `advanceHerdForTick`.
- **Scheduler/Night caller.** Night tick evaluates `thermalBandsForDay` and mitigation.
- **Persisted state + invariants.** Herd health/condition; environmental weather from `dailyWeather(seed, day)`.
- **Observation / alert.** `buildObservation` and `observe-alerts.ts` publish heat warnings with next enabling tools.
- **Ledger / NAV.** No direct cash; health/weight change flows to NAV.
- **Exact source symbols.** `heatIntakeFactor` `livestock-ration.ts:800`; `thermalBandsForDay` `:905`; `shelterThermalRelief` `:963`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Ventilation/water intervention mutates persisted state and changes next-tick intake (source-verified).
- "Cold drafts on young pigs" is modelled via `assessCreepZone` (`livestock-ration.ts:620-636`) and `assessColdWetNewborn` (`:1063-1118`). Pass.

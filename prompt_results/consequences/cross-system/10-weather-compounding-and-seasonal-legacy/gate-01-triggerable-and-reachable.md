# Gate 01 — Triggerable and reachable

A seeded daily draw, event, compound-campaign step, or Night pass reaches every weather exposure in the coverage matrix; prose scenarios without a live caller do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Daily weather derived from seed/day, validated on construction | `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#validateDailyWeather` |
| Registration/availability predicate | Read tools expose weather/field state; availability filters by phase and state | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | Event engine arms campaigns and settles steps through the dispatcher | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/engine/events.ts` (consumes `COMPOUND_DISASTER_CAMPAIGNS`) |
| Engine mutation | Campaign schedule and active-step resolution per campaign id and start day | `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`, `src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters` |
| Scheduler/Night caller | Night/event pass settles active compound steps against weakened state | `src/farmbench/engine/events.ts` (iterates `activeCompoundDisasters`), `src/farmbench/engine/weather.ts#advanceClimateState` |
| Persisted state | Regime, seed, day, field soil/water, herd condition, work orders | `src/farmbench/engine/weather.ts#climateRegimeForYear`, `src/farmbench/engine/weather.ts#createClimateSystem` |
| Observation/alert | Field weather, work-window, frost, and perennial alerts surface exposure | `src/farmbench/engine/weather.ts#fieldWeather`, `src/farmbench/engine/work-windows.ts#assessWorkWindow` |
| Recovery action | Drain, irrigate, repair tile/pipe, replant, protect, dry, restore bedding | `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, `src/farmbench/engine/water-rights.ts#burstPipeOutcome` |
| Buyer/disposal gate | Graded harvest and stressed-herd sale gates price damaged output | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Cash, indemnity, and NAV post once and hash-stably | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/facade.ts#stateHash` |

Verdict: **Fully functional**

Evidence class: source-verified

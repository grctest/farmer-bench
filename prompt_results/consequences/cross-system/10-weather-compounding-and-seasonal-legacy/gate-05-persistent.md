# Gate 5 — Persistent

Soil/water/pest/perennial stamps and repair records survive documented ticks, phases and crop years. Evidence class: **source-verified**; the 730-day replay is **not re-probed**.

| Legacy | Stored on | Year-365 behaviour | Reader in the new year |
|---|---|---|---|
| Soil water, nutrients, compaction, `deepCompaction` | field soil | no reset path found | `updateSoilWithFlux`, `soilGradingQualityFactor`, `computeNav` |
| Runoff / erosion loss | field | cumulative, bounded by history | `runoffForField`, field history |
| Tile blowout / repair record | field drainage | persists until repaired | `settleFieldWeatherAndSoil`, infrastructure gate |
| Burst pipe stamp / cost-posted marker / repair record | field | persists until `repair_burst_pipe` | `pipeBurstIrrigationGate`, `settleAgronomyCharges` |
| Pest pressure / rotation inoculum | field, field history | bounded series; `yearsSinceCrop` reads prior years | `advancePestPressure`, `rotationPathogenPressure` |
| Perennial block yield history, injury, disease pressure | block | persists (bounded annual history) | `perennialBlockFactor`, `perennialBlockAlerts` |
| Herd health / condition / bedding / water reserves | herd | persists | livestock tick, sale gate, welfare |
| Structure condition / storm record | structure | persists | NAV `applyStructureWeatherDamage` |
| Climate regime | `state.climate` | year-indexed regime sequence; history retained | `weatherForStateRead` |
| Event rows | `state.events` | retained with start/expiry ticks | `isEventActive`, observation |

Search of the writers/readers found no branch that clears these because `yearIndex` changed. The only year-scoped item is the campaign `startDay` comparison, which is precisely F10-01: it repeats rather than persists correctly.

## Year-boundary case W-YEAR (730 days)

Baseline at day 300 of year 0: soil water depleted by drought, deep compaction 0.6, pest pressure high, a blown tile with an open repair order, a perennial block with frost injury, a herd with cold-stressed condition, and an armed compound campaign. Trigger: `end_day` through day 365 into year 1. Immediate effect: `yearIndex` increments; no weather legacy field is rewritten. Delayed effect: the regime sequence may draw a new regime for year 1 (`climateRegimeForYear`), while soil/compaction/pest/perennial/herd stamps remain. Spread: `settleFieldWeatherAndSoil`, `advancePestPressure`, `perennialBlockFactor` and `computeNav` read the same persisted values. Persistence: yes. Recovery: drain, repair, replant, protect. Settlement: no posting on rollover. Verdict: pass for persistence; F10-01 for campaign behavior.

## Verdict

Gate 5 passes for legacy persistence.

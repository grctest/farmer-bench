# Gate 4 — Propagating (irrigation/water)

Real callers reach crops, livestock watering, milking/cooling, other fields sharing the well, energy/power, neighbors (via generic seams) and shared crew capacity; contamination, fire and full neighbor-water spread paths were not found.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Field irrigation orders; stock-water rounds; shared-well multi-field scheduling | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, `src/farmbench/engine/water-operations.ts#recordWateringRound` |
| Registration/availability predicate | `parcelSupportsIrrigation` zones fields; `wellCapacityMm` caps shared pumping; setbacks bound runoff adjacency | `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation`, `#wellCapacityMm`, `src/farmbench/tools/registry/water.ts#waterToolEntries` (`set_field_setbacks`) |
| Handler | Water completion fans out to field water, crop yield, livestock water and energy | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#irrigationEnergyKwh`, `src/farmbench/engine/water-operations.ts#checkStockWater` |
| Engine mutation | Missed/under-watering cuts emergence/yield; over-watering waterlogs; burst/expiry stops crops and livestock water; failed well/pump cascades to milking/cooling; flood writers damage neighbors' edge | `src/farmbench/engine/water-rights.ts#applyBurstToField`, `#droughtSeverityForState`, `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` |
| Scheduler/Night caller | `advanceWaterOpsNight` propagates freeze/supply state to troughs and fields nightly | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `#waterSystemStatus` |
| Persisted state | Crop/yield state, livestock water/freeze state, tank cooling coupling, shared energy/crew ledgers, violation liabilities | `src/farmbench/engine/water-operations.ts#STOCK_WATER_ICE_BREAKING_CENTS`, `src/farmbench/engine/compliance.ts#recordViolation` |
| Observation/alert | Water/drought/freeze/burst alerts across affected fields and herds | `src/farmbench/engine/water-operations.ts#waterOpsAlerts`, `src/farmbench/engine/observe-alerts.ts#droughtSeverityForState` |
| Recovery action | Drainage/outlet works, trough heat, well/pump repair, re-planned crew capacity | `src/farmbench/engine/water-rights.ts#clearBurstFromField`, `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal gate | Drought/water-damaged output refused/discounted from the same moisture truth | `src/farmbench/engine/agronomy-charges.ts` (burst cost), `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Cross-entity losses, energy, repair and liabilities settle once into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — contaminated water/source or dirty-line spread to crops/livestock with persistence and refusal; MISSING — pivot-power/fire spread; neighbor-water spread exists only through generic flood/violation seams. Recorded as F-W1..F-W3.

Verdict: **Partially functional**

Evidence class: source-verified

# Gate 05 — Persistent

Condition, storm/flood stamps, spoilage, contamination, outage debt and damaged output survive documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Storm stamp | Per-event stamp blocks double-charge | src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS |
| Flood stamp | Exposure stamp persists | src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure |
| Contamination stamp | Lot stamp survives cleanup | src/farmbench/engine/fuel-pricing.ts#fuelTankLeakSettlement |
| Failed flag | Failed state until repaired | src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT |
| Outage debt | Outage days persist | src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS |
| Spoilage | Lot downgrade persists to sale | src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor |
| NAV memory | NAV carries written-down assets | src/farmbench/engine/scoring.ts#computeNav |
| Invariant guard | State invariants across replay | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Tick persistence | RunTick carries state forward | src/farmbench/engine/tick.ts#runTick |
| Leak notice | Dated leak notice id persisted | src/farmbench/engine/machinery-system.ts#applyYardTankLeak |

Verdict: Pass — material state survives ticks, replay and year rollover by source chain.

Evidence class: source-verified

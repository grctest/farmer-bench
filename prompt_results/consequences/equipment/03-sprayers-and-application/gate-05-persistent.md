# Gate 05 — persistent

Persistent — material effects survive the next tick, phase and crop-year boundary for their documented duration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Lay-up, drain, inventory and year-rollover paths | `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp`; `#inventoryPesticide` |
| Registration/availability predicate | Lay-up requires shed placement and a registered machine | lay-up guard (`laidUp`, `layUpStructureId`, `sprayerLayUp`) |
| Handler | Drain/lay-up flags the machine; inventory tracks expiry; storage efficacy decays | `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp`; `#storageEfficacyFactor` |
| Engine mutation | Freeze-risk exposure when wet through frost; contamination/resistance/carryover counters persist | `src/farmbench/engine/machinery.ts#sprayerWaterFreezeRisk`; `#machineColdExposureLossPct` |
| Scheduler/Night caller | Night cold-exposure tick; year-boundary carry-over preserves residue/contamination/debt | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Residue per machine/field, contamination, REI/PHI clocks, wear, debt and damaged lots survive rollover | year-boundary persisted state (no reset) |
| Observation/alert | Lay-up and freeze-risk alerts before cold exposure; expiry alerts | lay-up/freeze/expiry observations |
| Recovery action | Thaw readiness, re-register and re-calibrate next season; history retained | next-season return path |
| Buyer/disposal gate | Carryover-affected lots still gated at sale after rollover | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | No duplicate postings across rollover; NAV durable | `src/farmbench/engine/scoring.ts#computeNav`; replay-safe ledger |

Verdict: Partially functional

Evidence class: source-verified

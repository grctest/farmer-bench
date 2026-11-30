# Gate 04 — Propagating (oats)

Gate statement: Oats failure reaches neighbouring stands, the nurse-crop companion, the following small grain, shared machines, bins, feed buyers, and liabilities through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spray/tillage orders touch shared capacity | Work-order machine scheduling path |
| Registration | Machine-capability checks route shared equipment | Scheduler machine-capability path |
| Availability predicate | Header/implement scope gates shared use | `src/farmbench/engine/harvest.ts#combineLossFromSettings` |
| Handler | Pest pressure advances across fields | `src/farmbench/engine/pests.ts#advancePestPressure` |
| Engine mutation | Rotation pathogen pressure penalises successor | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Scheduler/Night caller | Weed seedbank advances and spreads | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Persisted state | infectionPressure, seedbank, compaction persist per field | Field/pest persisted state |
| Observation/alert | Neighbour/rotation risk disclosed to agent | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Shared spray capacity is a coupling cost | Spray work-order cost path |
| Ledger/settlement | Bin mixing spreads spoilage share across lots | `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |

Verdict: Pass — propagation uses live engine callers, not prose.
Evidence class: source-verified.

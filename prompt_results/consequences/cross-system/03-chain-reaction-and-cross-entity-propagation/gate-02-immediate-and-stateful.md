# Gate 02 — Immediate and stateful

The first effect changes a persisted health, quality, condition, capacity, water, or liability field.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Sick-animal intake stamps disease | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Schema | Caller attestation discarded | `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs` |
| Registration | Calibration response table published | `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE` |
| Handler | Night fold applies origin mutation | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Engine mutation | Wet grain stamps holding hours | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Scheduler caller | Wear applied on machine use | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Persisted state | Burst-pipe gate stamped on field | `src/farmbench/engine/water-rights.ts#burstActive` |
| Observation | Origin mutation visible in build | `src/farmbench/engine/observe.ts#buildObservation` |
| Buyer gate | Grade re-derived from persisted lot | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Settlement | Mortality debt settles integer loss | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |

Verdict: Pass. Evidence class: source-verified.

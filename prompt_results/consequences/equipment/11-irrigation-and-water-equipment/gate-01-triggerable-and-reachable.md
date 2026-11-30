# Gate 1 — Triggerable and reachable

Public irrigation/winterization/maintenance/infrastructure/Night paths reach every missed run, wrong rate, freeze, burst, right expiry and pump/structural failure; contamination and fire triggers have no writer.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Irrigation, winterization and water-ops tools public | `src/farmbench/tools/registry/water.ts#waterToolEntries` |
| Registration/availability | Order gates refuse infeasible irrigation with codes | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Handler | Irrigation completion settles field water + energy | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` |
| Engine mutation | Feasibility checks rights, capacity and burst state | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` |
| Scheduler/Night caller | Water-ops Night pass advances rounds and freeze state | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Persisted state | Winterization status and burst flags persist per field | `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Observation/alert | Burst outcome and water-ops alerts name recovery | `src/farmbench/engine/water-rights.ts#burstPipeOutcome` |
| Recovery | Winterize, service pivot, repair well/pump/structure | `src/farmbench/engine/water-operations.ts#servicePivot` |
| Buyer/disposal | Expired/missing rights refuse with named codes | `src/farmbench/engine/water-rights.ts#acquireWaterRight` |
| Ledger/NAV settlement | Water/energy use and repair post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — contamination trigger writer: no event creates contaminated source/line
water reaching crops/livestock (`WATER_CALLER_INPUT_HANDLING` /
`src/farmbench/engine/water-rights.ts#resolveWaterCallerInput` exist helper-only).

MISSING — pivot-power fire trigger writer in the traced irrigation seams (machine fire
path covers the pivot-as-machine only).

Verdict: Partial
Evidence class: source-verified

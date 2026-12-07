# Gate 7 — Recoverable at real cost

**Verdict: Fully functional (source-verified).**

Each break in the chain is reachable, priced once and bounded; residual damage remains.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `dry_batch`, `repair_tile`, `repair_burst_pipe`, `schedule_maintenance`, `spray_field` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `livestock-health.ts#recordTreatment`, `drying.ts#dryGrainLot`, `water-rights.ts#clearBurstFromField` |
| Scheduler / Night caller | Night tick |
| Persisted state | treatment records, cleared wet clock, `burstUntilDay` cleared by repair only |
| Observation / alert | `namedDeadlines` |
| Recovery action | treatment/dry/repair/containment |
| Buyer / disposal gate | `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/water-rights.ts#applyBurstFromField` |
| Evidence class | source-verified |

## Notes
`applyBurstFromField` is the single burst gate; only `repair_burst_pipe` clears the stamp via
`clearBurstFromField`, and the Night burst write is the sole writer (`water-rights.ts:1084-1107`).
Drying persists a residual heat-damage stamp instead of erasing history (`drying.ts:538-571`).

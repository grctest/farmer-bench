# Gate 3 — Progressive and bounded

**Verdict: Fully functional (source-verified).**

Repeated exposure compounds loss under published clamps with no unbounded snowball or instant reset.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `spray_field`, `start_work_order`, `manage_storage` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `community.ts#driftComplaintRisk` (bounded 0.9), `drying.ts#coStoredMycotoxinRisk`, `machinery.ts#breakdownHazard` |
| Scheduler / Night caller | `runTick` |
| Persisted state | standing, mycotoxin mate indexes, wear |
| Observation / alert | `conditionTrendIsFalling`, drift alert |
| Recovery action | isolate/dry/repair/contain |
| Buyer / disposal gate | `effectiveGradeForLot` |
| Ledger / NAV settlement | `computeNav` |
| Exact source symbol | `src/farmbench/engine/drying.ts#coStoredMycotoxinRisk` |
| Evidence class | source-verified |

## Notes
- `driftComplaintRisk` is clamped to 0.9 (`community.ts:780`).
- Co-storage contagion is a bounded share (25%) capped at 25 index points (`drying.ts:1072-1135`).
- `breakdownHazard` is a probability bounded by its inputs; wear is cumulative but repaired by a paid service.

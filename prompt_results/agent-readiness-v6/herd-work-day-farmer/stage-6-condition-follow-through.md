# Stage 6 — Condition follow-through

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/herd-work.ts + livestock registry; schema: condition modes take no caller score | source-verified |
| Reachable | Partially functional | livestock domain | source-verified |
| Executed | Partially functional | bodyConditionScore/bcsTrend/feedHazardTrigger (engine/livestock-depth.ts), conditionDrift (livestock-reserves.ts); Night caller: advanceHerdForTick (engine/livestock-tick.ts) | source-verified |
| Effective | Partially functional | Condition drift and hazard triggers derive from persisted state | source-verified |
| Observable and recoverable | Partially functional | feedHazardLotNotice (livestock-depth.ts:116) -> advanceHerdForTick (:1107); source symbols: tools/registry/herd-work.ts + livestock registry | source-verified |
| Settled and durable | Partially functional | No direct cash; state/invariants: bodyConditionScore/bcsTrend persisted | source-verified |
| Repeatable and economical | Partially functional | feedHazardTrigger is now called by feedHazardLotNotice, which has a live Night caller in livestock-tick.ts:1107 and uses uniqueNoticeId; stale HW-04 'no production caller' is resolved. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | track_condition mode=start/stop, get_welfare_report, manage_livestock action=inspect/reserves/feed, get_herd_status | source-verified |
| Exact schema (aliases / required / alternatives) | condition modes take no caller score | source-verified |
| Registration entry (exactly one) | tools/registry/herd-work.ts + livestock registry | source-verified |
| Availability predicate | livestock domain | source-verified |
| Handler | bodyConditionScore/bcsTrend/feedHazardTrigger (engine/livestock-depth.ts), conditionDrift (livestock-reserves.ts) | source-verified |
| Engine mutation | Condition drift and hazard triggers derive from persisted state | source-verified |
| Scheduler / Night caller | advanceHerdForTick (engine/livestock-tick.ts) | source-verified |
| Persisted state and invariants | bodyConditionScore/bcsTrend persisted | source-verified |
| Observation / alert | feedHazardLotNotice (livestock-depth.ts:116) -> advanceHerdForTick (:1107) | source-verified |
| Ledger / NAV settlement | No direct cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

feedHazardTrigger is now called by feedHazardLotNotice, which has a live Night caller in livestock-tick.ts:1107 and uses uniqueNoticeId; stale HW-04 'no production caller' is resolved. source-verified.

## Now-fixed items recorded here

- **HW-04 [RESOLVED]** — Feed-hazard trigger now has a production caller

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

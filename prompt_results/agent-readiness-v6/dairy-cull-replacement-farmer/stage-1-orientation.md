# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are age, production, condition, SCC, cull class/value, empty stalls, replacement due and slot capacity visible?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_herd_status` (`foundation.ts:282`), `get_genetics`, `get_observation`, `get_processor_queue` |
| Registration | foundation and livestock groups |
| Handler | `herdStatus` publishes condition, SCC/withdrawal, replacement target (`replacementTargetForHerd`, line 448), housing occupancy; depth status publishes processor queue |
| Engine | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (1487), `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` (807), `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (500) |
| Observation | `SalesCullObservation` in `src/farmbench/engine/observe.ts`
| Ledger/NAV | read-only |
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.

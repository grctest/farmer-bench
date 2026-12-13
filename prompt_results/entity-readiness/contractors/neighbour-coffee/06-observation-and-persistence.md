# Stage 6 - Observation and persistence

Verdict: **Partially functional**.

## Claim under test

`AdviceRead` is persisted with the source id, day and bounded advice, and `buildObservation`
discloses the lag, cost and next enabling tool.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Read is persisted with source, topic, bounded value and band | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 614-626; shape `src/farmbench/engine/info-state.ts#AdviceRead` (173-189) | source-verified |
| Stable server-owned id | `info-state.ts#adviceReadId` (220-227): seed + year/day + source + topic | source-verified |
| Bounded retention | `info-state.ts#MAX_ADVICE_READS` = 16 (205), `recordAdviceRead` evicts oldest (230-237) | source-verified |
| Expiry and alerts | `activeAdviceReads` (240-253), `adviceAlerts` (268-292), surfaced at handler 764 | source-verified |
| Observation discloses lag/cost/owner-hours/enabling tool | `src/farmbench/engine/observe.ts` info view 3430-3552: `publishedAdviceTerms` (156-175) spreads `costCents`, `ownerHours`, `lagDays`, accuracy, bias into each read; pending entries carry `dueAt`, `costCents`, `ownerHours`; `enablingTool: 'get_advice'` (3521) | source-verified |
| Observation is advisory-only | `ADVISORY_PROJECTION_BASIS` spread with `settlementInput: false` (3446, 3471, 3509) | source-verified |
| Survives a tick | Read and pending lists live in `extendedSystems.infoNetwork` in `FarmState`; no Night pass prunes reads (only `advanceAdviceNight` moves pending -> delivered) | source-verified |

## Findings

### NC-06 (Medium) - a full pending queue silently evicts a charged request

`info-advice.ts` 710-713 appends the new request then `.slice(-MAX_PENDING_ADVICE)` (24,
`market-advice.ts` 56). The owner hours were already charged at 681-692, and the evicted request
will never deliver a signal. Same for `adviceRequestKeys` (706-709), which can also allow a
same-day re-purchase after eviction.

Fix: reject with `ADVICE_QUEUE_FULL` before charging when the queue is at cap (or before
appending), or make the queue eviction refund the owner hours.

Positive regression: 24 pending + one more read -> `ADVICE_QUEUE_FULL`, no hours charged.
Negative regression: 23 pending + one read -> accepted and delivered at `dueAt`.

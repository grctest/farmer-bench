# Stage 6 - Observation and persistence

Verdict: **Partially functional**.

## Claim under test

`AdviceRead` is persisted with the source id, day and bounded advice, and `buildObservation`
discloses the lag, cost and next enabling tool.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Read persisted | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 614-626; `src/farmbench/engine/info-state.ts#AdviceRead` (173-189) | source-verified |
| Stable id | `info-state.ts#adviceReadId` (220-227) | source-verified |
| Bounded retention (16) | `#MAX_ADVICE_READS` (205), `#recordAdviceRead` (230-237) | source-verified |
| Expiry/alerts | `#activeAdviceReads` (240-253), `#adviceAlerts` (268-292), surfaced at 764 | source-verified |
| Observation discloses lag/cost/hours/enabling tool | `src/farmbench/engine/observe.ts` 3430-3552; `publishedAdviceTerms` (156-175); `enablingTool: 'get_advice'` (3521) | source-verified |
| Advisory-only label | `ADVISORY_PROJECTION_BASIS` with `settlementInput: false` (3446, 3471, 3509) | source-verified |

## Findings

### EB-07 (Medium) - a full pending queue silently evicts a charged request

`info-advice.ts` 710-713 appends then `.slice(-MAX_PENDING_ADVICE)` (24, `market-advice.ts` 56)
after owner hours were charged (681-692); the evicted request never delivers. `adviceRequestKeys`
(706-709) is evicted the same way, which can allow a same-day re-purchase.

Fix: pre-charge `ADVICE_QUEUE_FULL` rejection (or refund on eviction).
Positive regression: 24 pending + 1 -> `ADVICE_QUEUE_FULL`, no charge. Negative regression: 23
pending + 1 -> delivered at `dueAt`.

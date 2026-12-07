# Stages 7-8: Settlement and Evidence

## Stage 7 — Settlement

Design intent: [[lat.md/tool-plumbing]] says `settleDueProcessing` and the Night pickup operate on the same due date.

| Field | Trace |
|---|---|
| Public tool/action & schema | Internal `settleDueProcessing` (engine/market-system.ts:1004-1013) → `settleProcessingItems` (:1016-1053). |
| Registration / availability | Internal; runs from `advanceMarketSystem` on the `night` phase (market-system.ts:436-437). |
| Handler | :1004 |
| Engine mutation | For each due `processing` item: posts `cash` debit / `receivables` credit and removes the scheduled item (:1025-1050). |
| Scheduler/Night caller | market-system.ts:437 |
| Persisted state & invariants | `state.scheduled`, `state.ledger`, `finance.cashCents`. Due test uses `(dueYearIndex ?? year)*365 + dueDay <= now` (:1005-1010), so day-365 rollover is handled by the stored `dueYearIndex`. |
| Observation/alert | Obligations surface from the same scheduled items in the observation deadline list ([[lat.md/marketing-channels]] describes named deadlines generally). |
| Ledger/NAV settlement | Balanced cash/receivable posting once, then the item is removed (no replay). |
| Source symbol | engine/market-system.ts:1004 |
| Evidence class | source-verified |

Result: the fourteen-day receivable is real, posts once, and converts to cash on the Night path.

## Stage 8 — Settlement and evidence

| Field | Trace |
|---|---|
| Full loop | `send_to_processing` (receivable) → Night `settleDueProcessing` (cash). |
| 365-day outcome | `not re-probed`; no probe authorized. |
| Economic effect | Source-verified that dressing/grade/welfare/standing all price the receivable; not quantified. |
| Evidence class | source-verified wiring; committed-artifact design intent ([[lat.md/livestock]], [[lat.md/livestock-systems]], [[lat.md/tool-plumbing]]); runtime not re-probed |

The mechanic is not cosmetic: a receivable is booked at send and collected at Night. A fixed-seed 365-day result cannot be asserted in this audit.

# Stage 8 — Failure modes and recovery — futures position

Verdict: **Functional**. Insufficient margin, invalid quantity, blocked sale and duplicate close reject specifically and non-destructively. Evidence: source-verified.

## Evidence matrix

| Failure | Evidence class | Source symbol | Status |
|---|---|---|---|
| Insufficient margin | source-verified | opening/enforcement cash checks | specific |
| Duplicate close | source-verified | position status guard | idempotent |
| Blocked sale | source-verified | `lienSaleGuard` | specific code |
| No cash mint on loss | source-verified | `futuresSettlementEntries` payable branch | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `open_futures`, `close_position`, sale tools |
| Exact schema | no caller P&L amount |
| Registration / availability | markets domain |
| Handler | specific codes, no mutation on reject |
| Engine mutation | settlement posts balanced legs |
| Scheduler/Night caller | Night enforcement |
| Persisted state / invariants | position status, ledger |
| Observation / alert | margin notices |
| Ledger / NAV settlement | cash/payable once |
| Exact source symbols | `futuresSettlementEntries`, `lienSaleGuard` |
| Evidence class | source-verified |

## Findings raised here
None.

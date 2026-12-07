# Gate 9 — Settled and durable (sorghum)

Verdict: **Partial (ticket math source-verified; replay/year boundary not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Sale settlement. |
| Handler | `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:916`). |
| Engine mutation | Ticket lines: gross, shrink, drying, grade discount, docks, freight, net (`elevator.ts:926`). |
| Scheduler/Night caller | Ledger posting (not traced). |
| Persisted state | Cash, receivables, inventory removal. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), `computeNav` (`src/farmbench/engine/scoring.ts`). |
| Source symbol | `buildSettlementTicket`. |
| Evidence class | source-verified for the arithmetic; idempotency/replay not re-probed. |

The ticket net is the sum of named lines, with no separately rounded total (`elevator.ts:1004`).
Duplicate-completion and replay behaviour was not executed.

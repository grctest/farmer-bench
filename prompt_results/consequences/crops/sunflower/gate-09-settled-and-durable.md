# Gate 9 — Settled and durable (sunflower)

Verdict: **Partial (arithmetic source-verified; replay not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Sale settlement. |
| Handler | `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:916`); `settlementTicketForLot` (`elevator.ts:1034`). |
| Engine mutation | Ticket lines sum to net (`elevator.ts:1004`). |
| Scheduler/Night caller | Ledger posting (not traced). |
| Persisted state | Cash, receivables, inventory removal. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | `postLedgerEntry`, `computeNav`. |
| Source symbol | `buildSettlementTicket`. |
| Evidence class | source-verified arithmetic; idempotency not re-probed. |

Pound lots pass pounds and cents/lb into parameters named `quantityBu`/`priceCentsPerBu`; the
multiplication is unit-consistent, so no bushel conversion misprices the lot in this path.

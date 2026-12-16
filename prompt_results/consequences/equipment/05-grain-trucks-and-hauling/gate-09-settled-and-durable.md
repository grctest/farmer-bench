# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | haul, settle, sale |
| Engine | `ledger.ts#postLedgerEntry`; `crop-haul.ts#hasHaulReceipt` prevents a second haul receipt; `elevator.ts#elevatorSettlementTicketId` one row per payment; `hasLedgerOnceKey` for repairs/spills |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | deterministic ids |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `crop-haul.ts#hasHaulReceipt`; `elevator.ts#elevatorSettlementTicketId` |
| Evidence class | source-verified |

**Verdict: PASS.** Dual scheduler completion hooks cannot double-post the lot, fee or ticket.

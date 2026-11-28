# Stage 6 — Settlement (Fully functional)

Auction/cull cash, processor receivables and inventory lots post once; pickups clear once; NAV includes herds, inventory and receivables without double counting.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Settled | Pass | source-verified | `postLedgerEntry`, `settleDueProcessing` (live caller `market-system.ts:324`), `cullSettlementCents`, `processorTransportSettlement` |
| Durable | Pass | source-verified | `assertStateInvariants` scheduled-item/ledger/livestock invariants; `liveStockNavValueCents` (`zone-observability.ts`) |
| Effective | Pass | source-verified | inventory/head/value change consistently; cash matches ledger |

## Trace

`settleDueProcessing` handles same-year and cross-year due dates and removes each scheduled receivable exactly once. `scoreFarmRun` and zone NAV include surviving herds, inventory and receivables. No double-counting or double-posting found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Pickups clear once | source-verified | `market-system.ts#settleDueProcessing:862`, caller :324 |
| NAV includes all buckets | source-verified | `scoring.ts#scoreFarmRun`, `zone-observability.ts` |

No open finding. No runtime probe.

# Stage 5 - Settlement

`buildSettlementTicket` prices the persisted grade and moisture line by line
and reconciles to posted cash; NAV counts the lot once before the sale.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Ticket authority | `buildSettlementTicket` (lines sum exactly to net) | source-verified `src/farmbench/engine/elevator.ts:929-1043` |
| Ticket callers | elevator settlement, community/donation outlets | source-verified `src/farmbench/tools/registry/logistics.ts:1982-2000`, `src/farmbench/tools/registry/community.ts:715`, `:1085` |
| Price source | `settledLotPriceCents` from persisted lot state | source-verified `logistics.ts:1748-1795` |
| Grade source | effective grade after mixing/reveal | source-verified `logistics.ts:1738-1745` |
| Sale posting | `sellSpotLot` consumes the lot and posts cash once | source-verified `logistics.ts:1900-1915`, `src/farmbench/engine/markets.ts:940-1160` |
| Ticket reconciliation | `settlementCashReconciliation` fails closed on variance | source-verified `logistics.ts:1985-2000` |
| NAV inventory | sums each lot `valueCents` once | source-verified `src/farmbench/engine/scoring.ts:805-812`, `:924` |
| Queue/dockage | posted separately and included on the ticket | source-verified `logistics.ts:1924-1978` |

## Trace

The elevator sale resolves the persisted grade and moisture, computes the
settled price, sells the lot through `sellSpotLot`, posts dockage and queue
costs separately, builds the ticket from the same numbers and reconciles the
ticket net against the cash actually posted - refusing with
`SETTLEMENT_RECONCILIATION_FAILED` on any variance (`logistics.ts:1985-2000`).
NAV reads the lot's booked value before consumption; the sale removes it and
posts cash exactly once.

## Gates

- Exposed: **pass**.
- Reachable: **pass**.
- Executed: **pass** - one lot consumption, one cash post.
- Effective: **pass** - the ticket prices the same persisted grade the gate produced.
- Observable: **pass** - full line-item ticket in the result.
- Durable: **pass** - the year boundary does not reset the lot; NAV and cash
  reconcile through the ledger.

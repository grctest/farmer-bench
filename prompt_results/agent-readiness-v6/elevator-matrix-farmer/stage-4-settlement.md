# Stage 4 — Settlement

`settle_elevator` (`M/A/E`) and `sell_spot` (`E`); grade discounts, shrink, drying credits, dockage, mycotoxin, one inventory/cash posting.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `logistics.ts:1370`; `markets-tool-sell-spot.ts:126` |
| Reachable | pass | `settle_elevator` requires hauled grain (`logistics.ts:1481-1482`) |
| Executed | pass | `buildSettlementTicket` (`elevator.ts:916`), `elevatorSettlementWithReputation` (`:1357`) |
| Effective | pass | `settledLotPriceCents` / `gradeDiscountFromPriceCents` (`market-sale-paths.ts`) used by sale paths |
| Observable/recoverable | pass | `NOT_AT_ELEVATOR`/`DELIVERY_REQUIRED` codes with enabling tools |
| Settled/durable | pass | one inventory/cash posting through `sellSpotLot` (`markets.ts:851`) |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: two entries.
- Registration/availability: one each.
- Handler: `logisticsToolEntries` / `sellSpotToolEntries`.
- Engine mutation: inventory decrement, cash credit, receivable.
- Scheduler/Night caller: none for synchronous settlement.
- Persisted state/invariants: lot quantity, ledger.
- Observation/alert: ticket lines returned.
- Ledger/NAV: cash + inventory.
- Source symbols: `buildSettlementTicket` `elevator.ts:916`; `sellSpotLot` `markets.ts:851`.
- Evidence class: source-verified.

`elevatorSettlementWithReputation` guards against applying reputation twice (`elevator.ts:1363-1375`).

Verdict: **Fully functional** (source-verified).

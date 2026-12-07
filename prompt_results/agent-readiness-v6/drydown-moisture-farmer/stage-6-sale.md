# Stage 6 — Sale

`settle_elevator` (`M/A/E`) and `sell_spot` (`E`) for identical moisture rejection, drying/shrink, grade/mycotoxin, lien, delivery and caller-price gates; `ELEVATOR_REJECTED` → `manage_storage action=dry_batch`; paid vs gross bushels.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `logistics.ts:1370`; `markets-tool-sell-spot.ts:126` |
| Reachable | pass | requires hauled grain / delivered lot |
| Executed | pass | `settledLotPriceCents` (`market-sale-paths.ts`) shared by outlets; `sellSpotLot` (`markets.ts:851`) |
| Effective | pass | `mycotoxinRiskIndex` gate in `sell_spot` (`markets-tool-sell-spot.ts:573`) |
| Observable/recoverable | pass | rejection with enabling `manage_storage` dry action |
| Settled/durable | pass | one inventory/cash posting |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: two entries.
- Registration/availability: one each.
- Handler: `logisticsToolEntries` / `sellSpotToolEntries`.
- Engine mutation: inventory decrement, cash credit.
- Scheduler/Night caller: none.
- Persisted state/invariants: lot quantity, paid bushels.
- Observation/alert: ticket lines / rejection codes.
- Ledger/NAV: cash + inventory.
- Source symbols: `settledLotPriceCents` `market-sale-paths.ts`; `sellSpotLot` `markets.ts:851`; `lienSaleGuard` `lender.ts`.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).

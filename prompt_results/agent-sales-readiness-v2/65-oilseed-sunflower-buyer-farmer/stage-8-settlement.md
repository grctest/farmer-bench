# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Result: partially functional (technical yes, economic unit inconsistent).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured (not re-probed). Source-derived outcome below.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Sale posts real cash and consumes inventory | `sellSpotLot` | src/farmbench/engine/markets.ts:850-974 | source-verified |
| Direct channels post buyer standing and labour separately | `recordBuyerSale`, `directLabourCostCents` | src/farmbench/tools/registry/market-channels.ts:1024-1049 | source-verified |
| Elevator/spot path converts via a different formula (catalog per-lb × quote/market ratio), not the direct-channel lb→bu gate | `unitPrice` in `sell_spot` | src/farmbench/tools/registry/markets-tool-sell-spot.ts:438-453 | source-verified |
| Receivables/deferred settlement supported | `sellSpotLot` settlementAccount | src/farmbench/engine/markets.ts:861, 954-964 | source-verified |

## Source-derived outcome (not probed)

- Both outlets settle real cash and debit inventory (not cosmetic).
- The same pound lot settles at ≈25¢/lb through the elevator/spot path but ≈1¢/lb through `oil_crush` and the lb-declared direct channels.
- So the year does show cash and standing, but the price is unit-inconsistent by roughly 30× depending on outlet.

Because no dispatcher probe was authorized, the exact ledger delta is not observed; the direction follows from the source arithmetic in Stage 3.

# Stage 6 - Sale

Config: seed 1 (no run executed), `realism_v1`, `standard` opening, 365 days / 1,460 ticks.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `sell_spot` registered once (markets, evening); crop redirect exists for root weight lots. |
| Reachable | Pass | Evening phase, stored lot, buyer/market price for the crop. |
| Executed | Pass (source) | `sellSpotLot` settles by lot id. |
| Effective | Pass (source) | Settled price uses grade/storage-adjusted engine quote; caller price ignored unless engine-derived. |
| Observable/recoverable | Pass | Redirect names `sell_spot`/`sell_direct` for root lots; lien guard names payoff/release. |
| Settled/durable | Pass (source) | Cash/inventory posted once. |
| Repeatable/economical | Not established | No run. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Spot sale prices the named lot | `src/farmbench/engine/markets.ts#sellSpotLot` | SV |
| Settled lot price is the engine authority | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | SV |
| Grade discounts come from one canonical table | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | SV |
| Root-aware redirect returns `sell_spot` (and direct extension) | `src/farmbench/engine/application-constraints.ts#rootAwareSaleRedirect`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | SV |
| `sell_product` redirects raw crop lots instead of settling them | `lat.md/tool-catalog.md#Markets and logistics`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | SV |
| Liened lots are refused until release | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` | SV |
| Bushel-only outlets reject non-bushel lots | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | SV |

## Trace

- Tool/schema: `sell_spot` (markets, phase E); `sell_direct` (M/A/E) for direct channels; `settle_elevator` is not valid for root weight lots.
- Availability: evening close; lot exists; crop has a quote.
- Handler/engine mutation: `sellSpotLot` removes/reduces the lot, posts crop-sales/cash.
- Scheduler/Night caller: none; synchronous sale.
- Persisted state/invariants: inventory quantity in lot unit; cash integer.
- Observation/alert: market standing and sale history.
- Ledger/NAV settlement: one balanced entry per sale; grade and storage loss already embedded in lot quantity/grade.
- Rejection/recovery: unknown lot, non-bushel outlet, lien block, no buyer - each specific and non-destructive.

## Notes

Root lots are weight-unit lots, so the elevator/haul path is not applicable; `lat.md/marketing-channels.md#Unit-aware crop sale routing` documents `haul_load` refusing non-`bu` lots. The sale consumes persisted lot truth rather than a caller grade/price.

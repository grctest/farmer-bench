# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Verdict

**Structurally real, not runtime-proven.** Every leg from quote to ledger exists in source, but no fixed-seed run was executed in this audit, so the realized proceeds are not claimed.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Cash posting | `markets.ts#sellSpotLot` posts the sale ledger entry after pricing | source-verified | Pass |
| Receivable paths | Forward/HTA contracts settle through the marketing contract and Night collection paths (`marketing-channels.md`) | source-verified | Pass |
| NAV sees inventory/cash | `scoring.ts#computeNav` reads inventory and cash accounts | source-verified | Pass |
| Buyer standing moves | `reputation.ts#recordSaleReputation` via `buyer-standing.ts#recordBuyerSale` | source-verified | Pass |
| Not cosmetic | The seasonal factor changes the target, the target changes the close, and the close is the settlement price - a direct chain with no notice-only hop | source-verified | Pass |
| Fixed-seed realized proceeds | Requires a dispatcher run | not re-probed | Not verified |
| Committed artifact for this lens | The reference year is committed but unprofitable on all seeds and is not evidence about this lens | committed-artifact (unusable for this claim) | Not evidence |

## Trace

The chain is `stepMarketPrices` (evening close, seeded) -> `pricesCents` -> `marketPrice` -> `spotQuoteForLot`/`settledLotPriceCents` -> ledger entry -> cash/inventory -> NAV. Every hop is a live source caller, so the mechanic is not notice-only or advisory. The value that can be claimed from source is the direction and the bounded shape: the pre-harvest pulse raises the target at its peak day, the harvest pulse lowers it, and the sale settles at whatever close is current. The magnitude in cents on a given seed is not claimed: it depends on the seeded deviations and on the crop, and would need an executed 365-day run to measure.

## Findings

No new finding at this stage; the unproven-runtime limitation is recorded in [verification.md](./verification.md).

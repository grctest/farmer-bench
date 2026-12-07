# Stage 10 — Sale economics by quality grade

**Stage question:** Does every alfalfa outlet pay settled truth (never a caller price), do US No.2/sample earn less than US No.1, and is freight/shrink charged with a 0.8 contract fallback for an unsold lot?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Alfalfa has market outlets | `src/farmbench/catalog/data/markets/markets.json:34,87,164` (`crop_ids` include alfalfa) | source-verified | confirmed |
| Settled price authority | `src/farmbench/engine/market-sale-paths.ts:474` (`settledLotPriceCents`) | source-verified | confirmed |
| Grade discounts | `src/farmbench/engine/grade-discounts.ts:21` (`GRADE_DISCOUNTS`: US No.1 0, US No.2 0.02, sample 0.15) | source-verified | confirmed |
| Settlement ticket | `src/farmbench/engine/elevator.ts:916` (`buildSettlementTicket`) | source-verified | confirmed |
| Caller price cannot override | `settledLotPriceCents` uses engine market quote + lot value only; docs `market-sale-paths.ts:466-473` | source-verified | confirmed |
| Every outlet routes through settled pricing | `markets.ts:794`, `market-channels.ts:1080`, `markets-specialty.ts:1272`, `markets-tool-sell-spot.ts:607`, `markets.ts:738` (forage) | source-verified | confirmed |
| Contract fallback | `src/farmbench/engine/timing-curves.ts` `CONTRACT_FALLBACK_FACTOR = 0.8`; `contractSettlementMode` | source-verified | confirmed |
| Hay sale price 18¢/kg | `src/farmbench/catalog/data/products/feed.json:165` | source-verified | confirmed |

## Full trace

`sell_spot`/`sell_forage`/contract delivery → lot lookup → `lotQualityPricingInputs` → `settledLotPriceCents` (grade-adjusted market quote, refusal matrix) → `buildSettlementTicket` (moisture shrink, grade discount, freight, handling) → ledger cash/receivable → NAV.

## Source-verified specifics

- Grade ordering is monotone: US No.1 pays full, US No.2 pays 2% less, sample 15% less, and unknown grades take a 5% default haircut. So No.2/sample really earn less.
- A null base price or zero market quote refuses the lot (no cash), so an unsellable lot cannot be priced into money.
- `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR = 0.8` give a signed-buyer band vs a spot/feed fallback without a hard gate.

## Gaps

- Economic viability (whether alfalfa is profitable at 15,000¢/t after costs) is not established; no fixed-seed run.
- No runtime probe of a full sale.

# Stage 10 — Sale economics by florist grade and bunch price (`sunflower_flowers`)

## Stage question
Does every outlet settle stems/bunches × cents per bunch (never a bushel or 25¢/lb oilseed conversion), does grade A earn strictly more than B/C/cull, and can no buyer inject a price/grade or sell a pollination-failed lot as premium?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `sell_direct`, `settle_florist_demand`, `get_flower_enterprise_budget` |
| Reachable | Pass | source-verified | cooler + inventory + grade |
| Executed | Pass | source-verified | |
| Effective | Pass | source-verified | grade haircuts reach cash |
| Observable & recoverable | Pass | source-verified | refusal + enabling tool |
| Settled & durable | Pass | source-verified | ledger postings |
| Repeatable & economical | Partial | source-verified | demand cap (stage 13) |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Grade haircuts A<B<C<cull | `src/farmbench/engine/grade-discounts.ts:61-64` | source-verified | true |
| Settlement uses lot truth | `src/farmbench/engine/market-sale-paths.ts:474-560` | source-verified | true |
| Persisted grade authority | `src/farmbench/engine/flower-quality.ts:240-255` | source-verified | true |
| Florist settlement by grade | `src/farmbench/engine/flower-enterprise.ts:313-366` | source-verified | true |
| Bunch unit for sunflower_flowers | `src/farmbench/engine/markets.ts:256,388-394` | source-verified | true |
| Caller price ignored | `src/farmbench/tools/registry/diversification.ts:626-634` | source-verified | true |
| Cull-only refused at florist | `flower-enterprise.ts:324-329` | source-verified | true |
| Spot bushel outlet rejects flowers | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:136-149` | source-verified | true |
| No 25¢/lb oilseed conversion | `market-sale-paths.ts:289-300` (bunch gate); `markets.ts` unit override | source-verified | true |
| Florist + cull channels | `src/farmbench/catalog/data/markets/markets.json:104-132` | committed-artifact | true |

## End-to-end trace
`sell_direct`/`settle_florist_demand` → grade/channel gate → `flowerCoolingGate` → `settledLotPriceCents(grade, marketPriceBunch)` → `postLedgerEntry` cash/crop_sales → NAV.

## Source-verified specifics
- The oilseed `sunflower` lb→bu and 25¢/lb paths are explicitly separated; the flower lot is priced per bunch.
- A pollination-failed (low-quality) lot grades lower via `flower-quality.ts`, so it cannot settle as premium by label.

## Gaps
- None material; economic scale is stage 13.

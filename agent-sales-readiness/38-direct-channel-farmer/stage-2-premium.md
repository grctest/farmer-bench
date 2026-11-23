# Stage 2 — Premium

The central question: do `directPremiumPct` and `directSalePriceCents` produce an engine-derived price that the sale actually settles from, scaled by standing, with caller prices rejected? **Yes — this is real, not dead code.** The suspected advisory seam is disproved: `directPremiumPct` is called inside `directSalePriceCents`, and `sell_direct` calls that function on the live crop path, feeds the quote into `settledLotPriceCents` as the guaranteed floor, and settles through `sellSpotLot` to cash.

## What works

- `directPremiumPct(headline, standing)` (`src/farmbench/engine/direct-channels.ts:23-29`) scales the headline by `clamp(standing,0..100)/100`, so a 22% `direct_csa` headline at the default standing 70 yields 15.4%, rising to 22% at standing 100. Its live caller is `directSalePriceCents` (`direct-channels.ts:41`). [[lat.md/marketing-channels#Direct channels]]
- `directSalePriceCents(base, headline, standing)` (`:32-43`) is the engine quote. `sell_direct` calls it at `src/farmbench/tools/registry/market-channels.ts:518-522` with the catalog premium (`channelPremiumPct`, `:520`) and the per-channel standing (`:521`). Reported caller trace across `src/`/`tests/`: engine `:41`, handler `:518`, public barrels `public/engine.ts:460`, `public/engine-finance.ts:75`, and unit tests `tests/unit/engine/markets-certification-contracts.test.ts:223-225`.
- The quote reaches cash: `channelPrice` is passed as `marketPriceCentsPerUnit` into `settledLotPriceCents` (`:523-535`), which makes the grade-adjusted market quote a hard floor (`src/farmbench/engine/market-sale-paths.ts:116-122,170-183`), then `price` is handed to `sellSpotLot` (`:549-559`), which debits cash by `paidQuantity × price` (`src/farmbench/engine/markets.ts:419,427-428,445-453`). A second optional premium from active certifications is layered at `:536-538`. [[lat.md/events-markets#Markets and prices]]
- Caller-supplied prices are rejected. The handler reads only `channel`, `crop`, `quantity` (`market-channels.ts:216-217,295-299`) and the fallback schema exposes no price key for `sell_direct` (`input-schema-fallbacks.json`, `tools.sell_direct`), so a `priceCents` argument fails dispatch validation; any price-like keys are reported as `ignoredArgs` for finished goods (`:339-341,628`). [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- The premium curve is not observable before the sale (see [stage 1](stage-1-orientation.md)): the agent cannot see that standing 70 → 15.4% vs standing 100 → 22% without reading `directPremiumPct` source.
- `settledLotPriceCents` treats the lot's own settled value as authoritative and the channel quote as a floor (`:170-183`). A lot whose book value is below the quote settles at the quote (premium preserved), but the agent is given no pre-sale reconciliation of `channelPrice` vs `settledValueCentsPerUnit` to predict the exact cash.
- Standing is applied twice: once through `directPremiumPct` and again as `counterpartyScore` in `settledLotPriceCents` (`:528-530`) via `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61-64`, neutral 50, +2% at 70). This is undocumented in [[lat.md/marketing-channels#Direct channels]] and makes the headline premium an incomplete predictor.
- Probe note: no seeded run confirmed the realized premium because the `--seed 1` probe aborted before scoring.

## How to fix

- Return `channelPrice`, `settledPrice`, `premiumPct`, standing multiplier and source (`lot-value` vs `market-grade`) in a `sell_direct` preview/dry-run so the agent can observe the quote before committing.
- Document the two-stage standing application in [[lat.md/marketing-channels#Direct channels]] and [[lat.md/community-welfare#Counterparty reputation]], or collapse it into one standing term to avoid surprise compounding.
- Add a seeded test asserting that `sell_direct` at standing 70 vs standing 100 settles strictly more cash for an identical lot, and that a caller `priceCents` argument is rejected.

## Evidence

Source-verified: `direct-channels.ts:23-43`; `market-channels.ts:216-217,295-299,339-341,518-535,549-559,628`; `market-sale-paths.ts:116-122,170-183`; `markets.ts:419,427-428,445-453`; `reputation.ts:61-64`; `public/engine.ts:460`, `public/engine-finance.ts:75`; `tests/unit/engine/markets-certification-contracts.test.ts:223-225`. Runtime probe unavailable, see folder README.

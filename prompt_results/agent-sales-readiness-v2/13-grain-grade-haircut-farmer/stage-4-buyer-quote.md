# Stage 4 — Buyer quote

The agent must confirm the engine-derived quote is authoritative and a caller-supplied price is rejected. `sell_spot` fails closed on every caller price alias and settles from `settledLotPriceCents` over the engine quote; the reputation and certification adjustments are engine-derived too.

## What works

- `get_market_offers` side: `marketPrice(state.market ?? createMarketState(), crop)` supplies the live quote (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-153`), with `counterpartySalePriceCents` applying `reputationPriceMultiplier` from buyer standing (`src/farmbench/engine/market-system.ts:890-905`).
- Caller-price rejection: `attemptedSpotPriceArgs` filters `IGNORED_SALE_PRICE_ARGS` (`markets-tool-sell-spot.ts:98-100`) and any hit returns `INVALID_SALE`, `rejectionCode: 'CALLER_PRICING_IGNORED'`, `field` and `reason: 'spot price is engine-controlled'` (`:132-143`); the alias list is at `src/farmbench/engine/markets.ts:91-102`. [[lat.md/tool-domains#Result codes]]
- `settledLotPriceCents` receives `marketPriceCentsPerUnit: price` and the lot's own value/factor/index signals only from state (`markets-tool-sell-spot.ts:398-427`); `effectivePrice` then applies the certification premium from state (`:432-436`). No caller mark enters.
- The reputation-adjusted net quote is visible pre-sale in `saleableLots` (`src/farmbench/engine/observe-views.ts:341-350`).

## What is broken or missing for an AI agent

- **F-06:** `get_market_offers` itself still returns the raw `spotPriceCents` (`src/farmbench/tools/registry/observe.ts:1324-1360`) and does not apply buyer standing or grade, so an agent comparing tools sees two different "prices" for the same crop.
- The rejection is a hard error rather than an ignored-with-report result; an agent that includes a harmless `priceCents` hint gets no sale, which is safe but can be confusing. [[lat.md/tool-catalog#Markets and logistics]]

## How to fix

- Add grade and reputation fields to `get_market_offers` so it agrees with `saleableLots` and `sell_spot`, and document the two tools' roles.
- Keep the hard rejection (anti-mint) but include the engine quote in the error `data` so the agent can retry without a caller price.

## Evidence

Source-verified: `markets-tool-sell-spot.ts:98-100,132-143,150-153,398-436`; `markets.ts:91-102`; `market-system.ts:890-905`; `observe-views.ts:341-350`; `observe.ts:1324-1360`. Runtime probe unavailable (EIO), see folder README.

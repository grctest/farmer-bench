# Stage 4 — Standing interaction

`directPremiumPct` and `directSalePriceCents` must scale the grade-adjusted price by standing, and the combined price must be observable before settlement. The standing math is live for grain channels; it cannot reach a flower lot.

## What works

- `directPremiumPct(headline, standing)` scales by `clamp(standing,0..100)/100` (`direct-channels.ts:24-30`); `directSalePriceCents` returns `round(basePrice × (1 + premium/100))` (`:33-44`) with a positive-safe-integer base check (`:38-40`).
- Live caller: `market-channels.ts:760-764` with `basePrice` from the engine `marketPrice` or catalog base price (`:733-739`) and `standing` from `getBuyerStanding` (`:577-578`, `buyer-standing.ts:80-125`).
- The grade-adjusted price from `settledLotPriceCents` is computed on the same path (`market-channels.ts:765-776`), so for existing channels grade and standing do interact into cash.
- Standing is clamped at write time by `clampStanding` (`direct-channels.ts:140-142`, applied at `market-channels.ts:829-835`), and persisted standing is read on the next sale (`:772-774`).
- Honey analogue: `buyerStandingPriceMultiplier` (`apiary-quality.ts:443-454`) applies `BUYER_BAND_PREMIUM_PCT` (`:423-430`) into the apiary sale gate (`:891`).

## What is broken or missing for an AI agent

- No flower lot or florist channel means the combined price can never be computed for this persona: `sell_direct` returns `UNKNOWN_CHANNEL` (`market-channels.ts:343-349`) before `:760`.
- `channelPremiumPct` (`direct-channels.ts:145-147`) clamps to 0..200, which is wider than the 0..100 standing band; a catalog headline above 100 could produce a >2× price with no provenance check.
- No tool previews the combined grade+standing price; `get_market_channels` publishes the headline and `effectivePremiumPct` (`quotes.ts:299-307`) but not a payable bunch quote.
- Direct standing is applied twice (`market-channels.ts:760` and `:774`), so a measured flower premium would compound.

## How to fix

1. Add the florist channel and flower lot (F-01) so the existing chain reaches cash.
2. Add a `quote_direct` read tool returning `directSalePriceCents` with the grade-adjusted base and standing multiplier.
3. Narrow `channelPremiumPct` to the published 0..100 band or document why 200 is allowed (`direct-channels.ts:15-20,145-147`).

## Evidence

- `src/farmbench/engine/direct-channels.ts:15-20,24-44,140-147`; `tools/registry/market-channels.ts:577-578,733-776,829-835`; `engine/buyer-standing.ts:80-125`; `engine/apiary-quality.ts:423-454,891`; `tools/registry/quotes.ts:299-307`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'direct_csa', crop: 'pumpkin', quantity: 10 })` as the analogue. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: price from `market-channels.ts:760-776` with standing applied twice. [[lat.md/marketing-channels#Direct channels]]

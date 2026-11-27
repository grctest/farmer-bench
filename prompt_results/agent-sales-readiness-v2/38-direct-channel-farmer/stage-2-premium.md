# Stage 2: Premium

Do `directPremiumPct` and `directSalePriceCents` set an engine-derived price the sale settles from?

## Design intent

lat.md/marketing-channels#Direct channels: premium = headline pct scaled by standing/100; caller price marks are ignored.

## Source-verified evidence

- `directPremiumPct` (`src/farmbench/engine/direct-channels.ts:92-98`) and `directSalePriceCents` (`:101-112`) implement the standing-scaled price; live caller `market-channels.ts:928-932` passes `channelPremiumPct(channel.price_premium_pct)` and `getBuyerStanding(state, channelId).score` (`:728-729`).
- The resulting `channelPrice` feeds `settledLotPriceCents` (`:933-944`) and the final cash price (`:945-947`, `:958-970`); the livestock-product branch applies the premium as a posted cash adjustment (`:769-801`).
- Caller price/premium keys are filtered into `ignoredArgs` via `FINISHED_GOOD_PRICE_ARGS` + `IGNORED_SALE_PRICE_ARGS` (`:691-699`, reported at `:878`, `:1062`).

## Verdict

WORKS — the engine quote settles cash; caller-supplied prices are rejected.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)

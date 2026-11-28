# Stage 4 — Adjusted quote — macro-coupling farmer

**Status: PARTIAL — commodity pass-through applies; energy leg is zero.**

## What works
- `macroAdjustedUnitPriceCents(shockQuotedCents, price_index, commodityMove)` is applied in both the order path (`engine/input-market.ts:706-710`) and read quote (`market-input-quote.ts:73-77`), and in machinery fuel pricing (`machinery.ts:1178-1182`). (**source-verified**)
- Probe: `macroAdjustedUnitPriceCents(1000,'fertilizer',10,10) → 1060` (0.35×10 + 0.25×10 = 6%); `macroAdjustedUnitPriceCents(1000,'diesel',10) → 1010` because the fourth arg is omitted in production. (**runtime-probed**)
- The result is floored at 1 cent and rejected if unsafe, so a forged magnitude cannot mint a zero/negative quote. (**source-verified**)

## Broken / missing
- Half of the advertised pass-through is unreachable (stage 2); an agent comparing diesel quotes sees only the 0.1 commodity beta. (**source-verified** + runtime-probed)
- No quote reports the per-leg contribution or the beta values used. (**source-verified**)

## Fix
- Thread the energy move and emit `commodityAdjustmentCents` / `energyAdjustmentCents` in the quote payload.

## Evidence
- `engine/input-market.ts#macroAdjustedUnitPriceCents` + three live callers (listed above); `engine/supply-shocks.ts#supplyShockPriceMultiplier` supplies the pre-adjustment base.

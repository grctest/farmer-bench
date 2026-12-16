# Stage 4 - Standing interaction

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `direct-channels.ts#directPremiumPct` (87), `#directSalePriceCents` (96), `#clampStanding` (203), `market-channels.ts` price path (`:961-962`, `:1192-1196`), `apiary-quality.ts#buyerStandingPriceMultiplier` (484), caller `registry-livestock-bees-actions.ts:1666`.

## What works

- The florist premium is `headline × standing/100`, with standing clamped 0..100; the resulting bunch price is the one passed to `settledLotPriceCents`, so grade haircut and standing combine in one engine quote, observable in the result (`priceCentsPerUnit`, `standing`, `nextStanding`).
- The apiary ladder has its own standing-to-price path (`buyerStandingPriceMultiplier`), which is a separate product channel with a live caller - the nearest working analog, not a duplicate of the florist path.

## What is broken

No defect; two standing paths exist for two product families.

## Fix

None.

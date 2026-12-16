# Stage 3 - Standing premium

- Status: **works**, with a Medium sign defect.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `direct-channels.ts#directPremiumPct` (87), `#directSalePriceCents` (96), `#channelPremiumPct` (208), `#clampPct` (78), `market-channels.ts` price path (`:1192-1196`), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## What works

- `directPremiumPct = headlinePremium × standing/100`, so standing scales the realized premium; `directSalePriceCents = round(base × (1 + premium/100))` derives the bunch price.
- That price is the `marketPriceCentsPerUnit` handed to `settledLotPriceCents` (`market-channels.ts:1204-1222`), which caps it by the engine quote and applies the grade haircut; the sale settles from `settledPrice` (`:1241-1278`), so the helper is not decorative.
- The comment at `:1217-1221` documents that standing is not applied a second time.

## What is broken

`channelPremiumPct` clamps through `clampPct`, which floors at 0 (`direct-channels.ts:78-83`, `:207-210`). `flower_cull` declares `price_premium_pct: -60`, which becomes 0: the cull channel pays full base price instead of the published 60% discount, leaving only the grade haircut to differentiate it.

## Fix

Clamp premiums to a signed band (e.g. -100..200) instead of 0..200, or give the cull channel a separate discount field.

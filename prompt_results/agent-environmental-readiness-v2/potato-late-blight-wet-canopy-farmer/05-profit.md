# Stage 5 - Profit

Stage question: does a blight year settle a worse price once, with a fixed-seed counterfactual showing the protected field earns more?

## What works

- The blighted lot settles through the single quote chain: `spotQuoteForLot` (`src/farmbench/engine/markets.ts:852-937`) -> `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474-715`), with canonical grade discounts (`sample` 0.15, `US No. 2` 0.02, `US No. 3` 0.05; `src/farmbench/engine/grade-discounts.ts:21-67`).
- The harvest value write-down is carried by the lot's booked value, and the payable price is capped by the grade-adjusted market price (`src/farmbench/engine/market-sale-paths.ts:683-690`), so the blight loss reaches both cash and NAV (`src/farmbench/engine/scoring.ts:800-810`).
- `sellSpot` posts at the engine quote once, with no second grade haircut (`src/farmbench/engine/markets.ts:786-830`), and potato lots route to `sell_spot`/`sell_direct` rather than bushel-only haul paths (`src/farmbench/tools/registry/market-sale-redirect.ts:26-56`).
- Root lots decay at Night with the clamp/storability multipliers, so a low-storability blighted lot keeps losing value in storage (`src/farmbench/engine/crop-quality.ts:1414-1464`).

## What is broken or missing for an AI agent

- **No counterfactual lens exists for potato blight** (PB-8). The environmental lens set has no potato or blight entry (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522`), and the reference baseline publishes no such row. The protected-vs-unprotected profit claim cannot be evaluated with committed evidence; runtime not re-probed.
- **The outlet matrix promises price differences the settlement does not pay** (PB-3): a `sample` potato is paid at 85% of market at every outlet rather than refused at the processor, so the economic downside of blight is smaller than the published matrix implies.
- **The spray decision cannot be evaluated from the readout** (PB-1): the agent sees no sprayed flag or window membership at harvest, only a lower grade/value, so it cannot learn whether the protectant paid.
- **The reference scripted year is unprofitable** (`README.md:3`), so no profitable potato baseline is committed either.

## Verdict

Settlement is real, grade-aware and single-counted; the counterfactual is absent and unmeasured, and the outlet matrix overstates the blight penalty.

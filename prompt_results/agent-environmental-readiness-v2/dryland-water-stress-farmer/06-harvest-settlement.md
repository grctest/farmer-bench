# Stage 6 — Harvest settlement

Does the water-stress yield factor flow into actual harvested bushels and
revenue at settlement?

## What is supposed to happen

`lat.md/crops.md` → "Yield and harvest": the accumulated daily quality product
(which carries the water channel) multiplies yield potential, and the harvested
lot is priced at the engine quote.

## What the code does

- The water channel is folded into `dailyQualityProduct`
  (`src/farmbench/engine/phenology.ts`), which becomes `cumulativeQuality`.
- `src/farmbench/engine/yield.ts#biologicalYield(potential, dailyQualityProduct)`
  and `harvestedYield(...)` produce the harvest quantity in
  `src/farmbench/engine/crop-completion-harvest.ts`.
- Revenue settles via `markets.ts#spotQuoteForLot` / `sellSpotLot`
  (`lat.md/enterprise-economics.md` → "Chains and sale paths").
- `yield.ts#waterStressFactor` is advisory and has no settlement caller
  (authority map: `src/farmbench/validity/authority-map.ts:140`).

## What works

- The stage-Ky water factor is a real input to `cumulativeQuality`, so it reaches
  harvested bushels and therefore revenue.
- No second flat water multiplier is applied at settlement; the legacy helper is
  correctly excluded.

## Gaps for an AI agent

- The water channel is one factor among many in a geometric quality product
  (`dailyQualityProduct`), so its marginal effect on final bushels is not
  separately visible; the agent cannot attribute a revenue shortfall to drought
  vs pest vs nutrient (finding W-07 context).
- No settlement-time report shows `ETa/ETm` or the realized Ky by stage.

## Fix direction

- Publish a per-channel quality decomposition at harvest (water, heat, pest,
  nutrient) so the agent can attribute loss.

# Stage 3 — Beta-shaped uptake over thermal time

Are stage-shaped demand curves actually drawing from the pools?

## What is supposed to happen

`lat.md/nutrient-herd-detail.md` → "Uptake shapes": each crop/nutrient has a
beta `(alpha, beta)` shape; demand over a GDD interval is the normalized beta
CDF difference, and the drawn uptake is limited by the standing pool and by
what the crop can use. Legumes get a fixation credit.

## What the code does

- `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes` returns per-nutrient
  shapes; `cropUptakeBaseline` anchors total seasonal demand; both return `null`
  for unsupported crops.
- `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` evaluates the
  normalized incomplete beta CDF (Lentz continued fraction,
  `betaContinuedFraction`), clamped to 0..1.
- `nutrientDemandForGddInterval` converts it to kg/ha over the elapsed GDD
  interval, normalizing by `gddTarget`.
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (lines 192-322)
  computes `potential`, applies `cropNitrogenFixationFraction` for N, caps
  `uptake = min(soilDemand, pool)`, and debits via `applyNutrientFlux`.
- Live caller: `src/farmbench/engine/agronomy.ts` line 1377 inside
  `createAgronomySystem`.

## What works

- Uptake is genuinely stage-shaped: demand is distributed over the GDD interval
  actually elapsed, so an early application cannot satisfy late demand.
- Missing profiles throw (`TypeError`) instead of silently exporting zero, so a
  new crop must publish a profile before it can draw.
- Pool debit is capped at the actual pool (`applyNutrientFlux` validates and
  clamps), so uptake cannot drive a pool negative.

## Gaps for an AI agent

- **Organic-matter mineralization is credited without a pool debit on the
  spatial path.** The live grid path credits
  `max(0, organicMatterPct - 3) * 0.125` as `mineralizedN`
  (`src/farmbench/engine/spatial/grid-tick.ts:753-758`) and adds it to available
  N for uptake (`src/farmbench/engine/spatial/kernels.ts:140-143`); no code
  debits the organic pool. The originally cited
  `src/farmbench/engine/spatial-nutrients-spray-health.ts` lines 365-377 contain
  the same arithmetic but are no longer reached from the grid tick. This creates
  N from nothing and is the [Medium-High] caveat carried by the prompt
  (finding N-01, NEW-01).
- The scalar `applyCropNutrientUptake` has **no** OM mineralization term at all,
  so `lat.md/nutrient-herd-detail.md:17` ("applyCropNutrientUptake credits
  organic-matter mineralization at 0.125 kg/ha/day per point above 3%")
  describes only the spatial path. Documentation and implementation diverge
  (finding N-05).
- `nutrientDemandForGddInterval` truncates the interval at `gddTarget`; GDD
  accrued past maturity yields zero incremental demand, which is correct, but
  it means nutrient-limited stands that mature early stop drawing while pools
  stay charged.

## Fix direction

- In the spatial path, debit `activeOrganicNitrogenKgHa` by `mineralized`
  before adding it to `available`, or route the credit through the
  `updateSoilWithFlux` nitrogen-process ledger so mass balance reconciles.
- Decide one OM-mineralization authority (scalar vs spatial) and document it.

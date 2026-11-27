# Stage 6 — Stand recovery and yield effect

**Question**: does final population feed yield, and is the crust penalty reconciled and settled at harvest?

## What works (source-verified)

- `agronomy.ts#cropWeatherStress` returns `emergedPlants` (prior emerged × (1 − crust loss)) and `crustEmergenceFactor`; `agronomy.ts:1279` applies `Math.min(1, physicalQualityRaw * crustEmergenceFactor)`.
- Stand telemetry (`agronomy.ts:1450-1463`) persists `crustLossPct`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `crustRain48hMm`, and `replantRecommended` — so the penalty survives to harvest rather than being a transient notice.
- `crop-completion.ts:2303-2310` carries `crustLossPct`/`replantRecommended` into harvest reporting; `crop-operations.ts:1634-1671` models rolling as a partial recovery that halves accumulated loss and recomputes emerged plants from persisted truth.
- `engine/phenology.ts:183-192` types `emergedPlantsPerAcre`, `crustRain48hMm`, `crustLossPct`, `replantRecommended` on the stand, so replanting starts a fresh stand with fresh window effects.

## What is broken / missing

- Recovery arithmetic in `crop-operations.ts:1652-1661` divides by `Math.max(0.01, 1 - oldLossPct/100)`. When `oldLossPct` approaches 100 the ratio can exceed the prior emerged population; the `Math.max(0, …)` floor prevents negatives but not implausible increases. Not observed at runtime; flagged as a numerical edge case.
- A full 365-day fixed-seed harvest comparison (replant vs no replant, same seed) was **not run** — it would write run artifacts outside the assigned output folder. The yield effect is established structurally (source-verified settlement path), not numerically.

## Fix

Clamp the rolling recovery ratio to ≤1 of target population at `crop-operations.ts#applyRollingOperation` recovery patch. Document in `lat.md/crops.md` that crust loss is applied to emerged population and to `crustEmergenceFactor` at quality settlement, so the two channels are not mistaken for double counting.

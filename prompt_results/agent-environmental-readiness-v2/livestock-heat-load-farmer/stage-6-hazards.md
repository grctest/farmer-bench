# Stage 6 — Hazards

**Verdict: Losses settle; warnings can be truncated and weather can disagree.**

## Design intent

Condition drift and heat-hazard triggers should warn before losses, per `lat.md/nutrient-herd-detail.md#Body condition and hazards`.

## What works

- [source-verified] `bodyConditionScore`/`bcsTrend` (`livestock-depth.ts`) and `mitigateThermalLoad` (`livestock-ration.ts:861-889`) settle health and mortality effects; observation publishes hot-weather notices via `observe-views.ts:2144`.

## What is broken or missing for the agent

- [source-verified] `notices.slice(0, 3)` (`livestock-husbandry.ts:577`) can hide the very heat notice that explains a loss (M2).
- [source-verified] `get_herd_status` uses neutral/regime-blind weather (H1), so the warned band can differ from the tick's band.

## How to fix

- Prioritise safety notices in the slice and unify the weather source.

## Renewal (current source)

Stage is functional but lossy: `bodyConditionScore`/`bcsTrend` and `mitigateThermalLoad` settle health/mortality, and observation publishes hot-weather notices (`observe-views.ts:2144`), but `notices.slice(0, 3)` (`livestock-husbandry.ts:580`) can hide the explaining notice (F1).

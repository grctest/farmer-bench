# Soil-class ceiling stones farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: PARTIALLY READY.** The soil-class yield ceiling is genuinely applied at settlement, stone bruise dockage and a seeded harvester-damage cost are live, and class/compaction/stone/lime state is exposed. Two mechanics under-deliver: the harvest-time "wet-ground compaction uplift" is invoked without implement weight or tyre pressure (so it reduces to a 0.02 bump above 0.85 WFPS, a zone the traffic gate already blocks), and stale lime cannot mature inside one 365-day season under the default window. No fixed-seed profit proof exists for this lens.

**Lens:** inherent grading (class ceiling, wet compaction, stones, stale lime) setting a production ceiling; 365-day fixed seed, public tool surface. No live model provider invoked. All claims are **source-verified**; **no runtime probe was run**.

## Stage documents

1. [Soil class orientation](stage-1-soil-class-orientation.md)
2. [Class yield ceiling on the crop plan](stage-2-class-yield-ceiling-on-the-crop-plan.md)
3. [Wet-ground compaction uplift](stage-3-wet-ground-compaction-uplift.md)
4. [Stone damage and bruise dockage at harvest](stage-4-stone-damage-and-bruise-dockage-at-harvest.md)
5. [Stale lime ceiling drag](stage-5-stale-lime-ceiling-drag.md)
6. [Profit](stage-6-profit.md)
7. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/enterprise-economics.md` (Varieties and soil grading), `lat.md/crops.md` (Soil, Yield and harvest), `lat.md/precision-agronomy.md` (Variable rate), `lat.md/land-water.md` (Drainage, trafficability), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source anchors

- `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT`:61, `#soilClassYieldMultiplier`:79, `#compactionUplift`:93, `#compactionYieldFactor`:125, `#stoneBruiseDockagePct`:240, `#stoneDamageProbability`:246, `#stoneCeilingByCrop`:274, `#LIME_STALE_SEASONS`:301, `#LIME_STALE_DAYS_WITHIN_HORIZON`:312, `#limeStaleStatus`:347, `#limeStalenessYieldFactor`:412, `#soilGradingQualityFactor`:437.
- `src/farmbench/engine/crop-completion.ts` — class multiplier `:750, 947-949, 1030`; work-order uplift `:1086-1103`; harvest gradingFactor `:1742-1776`; stone dockage `:1735-1740`; stone damage roll `:2447-2460`.
- `src/farmbench/engine/observe-views.ts:1691-1707` (stone), `:1650-1655` (compaction), `:1831-1833` (lime status).
- `src/farmbench/tools/registry/field-work.ts#apply_lime`:330, `#soil_test`:614; `registry-work-order-lime.ts`.

## What works
Class cap, stone dockage/damage and lime status are exposed and class/stone reach settled yield and quality.

## What is broken or missing
Harvest-time compaction uplift is under-parameterized; stale lime is unreachable in a single season by default; no profitability proof.

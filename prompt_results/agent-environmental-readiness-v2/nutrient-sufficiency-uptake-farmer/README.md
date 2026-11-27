# Nutrient-sufficiency uptake farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: PARTIALLY READY.** The physiology is genuinely live: fertilizer products convert to N/P/K pools, beta-shaped uptake draws stage demand from those pools over thermal time, Liebig sufficiency and pH gate daily crop quality, and harvest export debits the pools. The main blocker is perception: `get_nutrient_status` publishes crude string sufficiency ("adequate"/"excessive") and ignores `nutrientUptakeProfile`, so an agent cannot see uptake fractions, the limiting nutrient or beta peak timing before yield is capped.

**Lens:** stage-shaped uptake and sufficiency converting soil N/P/K and pH into yield (not MRTN rate math); 365-day fixed seed, public tool surface. No live model provider invoked. All claims are **source-verified**; **no runtime probe was run**.

## Stage documents

1. [Pool and pH orientation](stage-1-pool-and-ph-orientation.md)
2. [Product-to-nutrient conversion](stage-2-product-to-nutrient-conversion.md)
3. [Beta-shaped uptake over thermal time](stage-3-beta-shaped-uptake-over-thermal-time.md)
4. [Sufficiency and pH limits on growth](stage-4-sufficiency-and-ph-limits-on-growth.md)
5. [Harvest export and profit](stage-5-harvest-export-and-profit.md)
6. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/crops.md` (Soil, Nutrients and fertilizer, Yield and harvest), `lat.md/nutrient-herd-detail.md` (Uptake shapes, Timing and retention), `lat.md/precision-agronomy.md` (Variable rate), `lat.md/enterprise-economics.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source anchors

- `src/farmbench/engine/soil.ts#applyNutrients`:636, `#nutrientSufficiency`:751, `#phQualityFactor`:690, `#applyNutrientFlux`:700.
- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`:32.
- `src/farmbench/engine/crop-operations.ts:259-263` — conversion in the fertilize work order.
- `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`:407, `#cumulativeBetaUptake`:617, `#nutrientDemandForGddInterval`:651, `#nutrientUptakeProfile`:712.
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`:187; `src/farmbench/engine/agronomy.ts:929-940, 1508-1510`.
- `src/farmbench/tools/registry/observability.ts#get_nutrient_status`:2327 (crude `sufficiency` block `:2371-2377`).

## What works
Product conversion, beta uptake, sufficiency/pH gating and harvest export all mutate real state and reach settled yield.

## What is broken or missing
The public nutrient-status tool does not expose `nutrientUptakeProfile`; no fixed-seed physiology counterfactual profit proof exists.

# Stage 1 - Orientation: test weight, protein band and the quality-price schedule before sale

## What the loop needs

Before marketing, the agent should see per lot: grade, test weight, protein, the quality-adjusted quote, and which band (malting vs feed) the lot falls in - so it knows whether to sell now, hold, or dry.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation`; saleable lots are projected in `src/farmbench/engine/observe-views.ts` lines 860-951.
- Published per lot: `grade`, `testWeightLbPerBu`, `proteinPct` (from `readGrainLotQuality`, `src/farmbench/engine/harvest.ts:986-1012`), `moisturePct`, `basePriceCentsPerUnit`, `gradeDiscountRate`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`/`spotQuoteSource` from `src/farmbench/engine/markets.ts#spotQuoteForLot`.
- Field-side protein projection: `get_field_status` publishes `projectedGrainProteinPct`, `projectedGrainProteinHint` (malting band + enabling tools) via `src/farmbench/tools/registry/observability.ts:742-766`.
- Nitrogen guidance tool: `get_malting_n_guidance` (`observability.ts:2138-2210`) is read-only and publishes the response surface and the N-rate band that hits 9-12.5%.

## What works

The agent can see the realized test weight and protein of a stored lot, the grade-adjusted quote, and the projected protein of a standing barley crop with the tools that change it. This is a complete pre-sale orientation surface for the barley edge.

## What is broken or missing

- The per-lot `gradeDiscountRate` reflects the *persisted grade*; it does not show the malting band's positive premium or the feed fallback price, so the agent sees the haircut but not the upside (F-16-02).
- `get_malting_n_guidance` accepts a caller-supplied `soilNSupplyLbAc` (line 2160), so the scheduled projection can be made to show any protein band the caller wants (F-16-03).

## Fix

Publish the malting-band settlement preview (premium or feed discount) per barley lot, and always derive soil N from field state in the guidance tool.

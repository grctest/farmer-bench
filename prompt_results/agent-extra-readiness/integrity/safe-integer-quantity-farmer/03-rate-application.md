# Stage 3 — Rate application

Question: do per-acre application rates produce non-negative integer quantities after rounding?

## What works

- Rate conversions are explicit and validated: `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` converts product rates to N/P/K, `src/farmbench/engine/soil-variable-rate.ts#KG_HA_TO_LB_AC` (0.892179) converts kg/ha, and manure applications convert lb/ton or lb/1,000 gal through `MANURE_NUTRIENT_UNITS` (source-verified).
- Over-application is bounded by catalog rate ceilings (`fertilizerMaxRateLbPerAcre`) and the hub checks non-negative quantities.

## What is broken or missing

- A per-acre mass rate naturally yields a fractional total; different paths round differently (some `Math.round`, some keep 2 decimals). There is no single rounding authority for "rate × acres → stored quantity", which is how fractional quantities enter inventory (F1).

## Evidence

- Source-verified: `fertilizer.ts`; `soil-variable-rate.ts`; `manure-application.ts`.

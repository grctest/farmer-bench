# Stage 10 — Byproducts and manure

Verdict: partial. Evidence: source-verified.

Catalog `daily_manure_kg_per_head = 25`; `SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.manureKgPerHeadPerDay = 25` (`calibrated-livestock.ts:58-63`) and `manureForDays:117-127` agree. `advanceHerdForTick` accumulates manure; `grazing.ts#manureHandlingEconomics` prices handling and `nutrient-herd-detail.ts` enforces setback/capacity on land application.

The distinction between pasture deposition and confined hay-barn manure is present in the nutrient/grazing seams but was not pinned by a seeded tick assertion (C-F5). Persistence across the phase boundary is source-derived, not runtime-proven.

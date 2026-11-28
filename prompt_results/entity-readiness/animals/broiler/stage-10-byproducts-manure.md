# Stage 10 — Byproducts and manure

Verdict: works. Evidence: source-verified.

Catalog `daily_manure_kg_per_head = 0.03` for broiler; `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.broiler:64-69` and `manureForDays:117-127` agree. `advanceHerdForTick` (`livestock-tick.ts:663` → `livestock.ts:519`) accumulates manure; `grazing.ts#manureHandlingEconomics` prices handling and `nutrient-herd-detail.ts` enforces setback/capacity on application (per `lat.md/nutrient-herd-detail.md`).

Bedding/litter is a distinct species-chore state (`manage_litter`), not silently converted to saleable manure. Cross-phase persistence is source-derived only; no fixed-seed tick was re-probed.

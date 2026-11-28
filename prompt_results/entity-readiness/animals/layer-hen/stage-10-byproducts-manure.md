# Stage 10 — Byproducts and manure

Verdict: works. Evidence: source-verified.

Catalog `daily_manure_kg_per_head = 0.025` for layer; `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.layer:70-75` matches and `manureForDays:117-127` uses the same rate. `advanceHerdForTick` (`livestock-tick.ts:663` → `livestock.ts:519`) accumulates manure into the herd/manure store; `grazing.ts#manureHandlingEconomics` prices handling; application/setback and capacity are enforced in `nutrient-herd-detail.ts` per `lat.md/nutrient-herd-detail.md`.

Bedding is a distinct care seam (`care.ts` bedding task, `species-husbandry.ts#manage_litter`) and does not silently convert to saleable manure. No runtime tick was re-probed, so persistence of the quantity across a phase boundary is source-derived, not runtime-proven.

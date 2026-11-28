# Stage 10 — Byproducts and manure

Verdict: works. Evidence: source-verified.

Catalog `daily_manure_kg_per_head = 20` for feedlot; `SPECIES_LIFECYCLE_BASELINES.beef_feedlot.manureKgPerHeadPerDay = 20` (`calibrated-livestock.ts:52-57`) and `manureForDays:117-127` agree. `advanceHerdForTick` accumulates manure; facility choice (confinement barn vs open lot) feeds the manure-handling economics in `grazing.ts#manureHandlingEconomics` and `nutrient-herd-detail.ts`, with setback/capacity rules on land application. Manure quantity is distinct from bedding state. Cross-phase persistence is source-derived; no tick was re-probed.

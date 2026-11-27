# Stage 5 — Fertility and yield debit

**Design intent.** `lat.md/crops.md#Soil` says lost topsoil and nutrients reduce pools and settled yield; `lat.md/scoring.md#NAV and outcomes` defines how quality reaches the score.

**Exposed / reachable / functional**

- P/K runoff is subtracted from soil via `applyNutrientFlux` (`agronomy-field-weather.ts:226-233`), so `soil.phosphorusKgHa`/`potassiumKgHa` really fall; `get_field_status` and `get_nutrient_status` publish those pools (`observability.ts:258-265`, `:1171`).
- Erosion loss is written to `field.erosionLossKgHa` and fed into `soilMemoryYieldFactor` (`src/farmbench/engine/agronomy.ts:984-993`), which multiplies `physicalQuality` → `cumulativeQuality` → settled biological yield (`agronomy.ts:1190-1233`). A nightly topsoil fraction is removed by `applyNightlyErosionLoss` (`agronomy.ts:784-792`).
- `environmentalQualityBreakdown` prices soil N/P/K sufficiency per acre (`src/farmbench/engine/scoring.ts:285-328`, `SOIL_QUALITY_CENTS_PER_ACRE = 8_000` at `:216`) and neighbour standing (`:330-341`); it is added to NAV at `:438`.

**Broken / missing for an AI agent**

- The erosion debit enters yield through the generic `soilMemoryYieldFactor` alongside weed/herbicide carryover; there is no standalone "erosion yield debit" line in `buildObservation` or `get_nav_breakdown`, so the agent cannot attribute a yield change to erosion versus other memory factors.
- `environmentalQualityBreakdown` does **not** price `erosionLossKgHa` directly; it prices P/K pools and standing, so a bare topsoil loss with unchanged P/K has no NAV line.

**Fix.** Add an `erosionYieldFactor` and an `erosionCents` component to `get_nav_breakdown`/`environmentalQualityBreakdown`, and expose both in `get_erosion_status`.

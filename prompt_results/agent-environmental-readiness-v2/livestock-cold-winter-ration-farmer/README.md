# Audit: The livestock-cold-winter-ration farmer

## Verdict

**Partially ready.** Cold uplifts, winter hay/silage rations, bedding multipliers, wind-chill danger, cover days and mortality settlement are all real and wired into the Night tick, with priced tools for ration and housing reads. The gaps are agent-visibility and boundary conditions: `get_herd_status` is regime-blind, its bedding-dry window is 2 days while the engine uses 7, cold uplifts only apply inside the winter season, and "confined" housing is treated as heated water without a trough heater.

- **Lens:** cold winter and wind-chill raising feed/bedding demand and dangerous chill, with winter housing and rations deciding survival.
- **Method:** source-first. Root `README.md`, non-test `lat.md/` docs, then all cited symbols. **Runtime-probed: none** (`bun` unavailable); claims **source-verified**.
- **Scope:** winter ration/housing and mortality; newborn brooders, heat load, pasture rotation and marketing excluded.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works (divergent reads) |
| 2. Cold uplift | [stage-2-cold-uplift.md](stage-2-cold-uplift.md) | Partial |
| 3. Winter ration and housing | [stage-3-winter-ration-and-housing.md](stage-3-winter-ration-and-housing.md) | Works |
| 4. Bedding | [stage-4-bedding.md](stage-4-bedding.md) | Partial |
| 5. Wind-chill danger | [stage-5-wind-chill-danger.md](stage-5-wind-chill-danger.md) | Works |
| 6. Reserves and mortality | [stage-6-reserves-and-mortality.md](stage-6-reserves-and-mortality.md) | Works |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/livestock-systems#Nutrition and growth` and `#Housing and grazing`, `lat.md/community-welfare`, `lat.md/nutrient-herd-detail#Reserves and mortality`, `lat.md/weather#Daily weather`, `lat.md/tool-domains`, `lat.md/tool-catalog`.
- Engine: `src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT` (:94), `#MONOGASTRIC_COLD_UPLIFT` (:96), `#WINTER_BEDDING_MULTIPLIER` (:106), `#winterRationForHousing` (:459); `src/farmbench/engine/livestock-depth.ts#coldStressIndex` (:289), `#stressIsDangerous` (:299); `src/farmbench/engine/livestock-tick.ts` (:993-1046); `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` (:272), `#dailyMortality` (:194).
- Tools: `src/farmbench/tools/registry/field-work.ts#get_winter_ration` (:1301), `src/farmbench/tools/registry/foundation.ts#get_herd_status` (:112), `src/farmbench/tools/registry/housing.ts#move_herd`.

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

# Stage 1 - Identity, catalog and discovery

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Catalog id `alfalfa`, display name `Alfalfa (perennial forage)`, GDD basis `per_cut` at 5/30 C with 1,000
C-days, harvest months [5, 6, 8, 9] as four cuts, null N credit and null N reference, final planting day 250,
`SPECIALTY_CROP_IDS` membership, 17.5 lb/ac seed at a 0.5 stand fraction and 25 L/ha, and a hay profile of
20-30% harvest moisture, 14-16% ideal, 15-18% safe and 22% severe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog id/name/GDD/N fields | `catalog/data/crops/alfalfa.json`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | source-verified |
| Harvest months published | `alfalfa.json` (`harvest.kind: months`, `[5,6,8,9]`); `src/farmbench/tools/registry/observability.ts#getCropGuide` (`harvestMonths`) | source-verified |
| Null N credit and reference | `alfalfa.json` (`nitrogen_credit_lb_ac: null`, `nitrogen_reference_lb_ac: null`) | source-verified |
| Final planting day 250 | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.alfalfa = 250`, `#finalPlantingDayForCrop` | source-verified |
| Specialty membership | `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS` includes `alfalfa` | source-verified |
| Seed population | `alfalfa.json` (17.5 lb/ac, 0.5 stand, 25 L/ha FS25 reference); `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` (200,000 seeds/lb -> 3,500,000 planted; band 1.5-6M; accepted) | source-verified |
| Hay profile | `catalog/data/grain-handling.json` alfalfa (20-30 typical, 14-16 ideal, 15-18 safe, 22 severe, 72-120 h holding) | source-verified |
| Specialty terms | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`premium_alfalfa`) | source-verified |
| Discovery | `get_crop_guide`, `get_field_status` | source-verified |

## End-to-end trace

- **Public tool/action:** `get_crop_guide`, `get_field_status` (observe, phase `*`).
- **Schema/registration/availability:** `observabilityToolEntries`.
- **Handler:** `getCropGuide` -> `findCropDefinition`; `getFieldStatus` -> stand reads.
- **Engine mutation / scheduler / Night:** none (read-only).
- **Observation/alert:** window, stages, harvest months, stand age, expected cuts.
- **Ledger/NAV settlement:** none.

## Discrepancies

- **ALF-08 (Low):** the catalog price is 15,000¢/t while the documentation says 20,000.
- The four harvest months are published but not enforced (ALF-07).

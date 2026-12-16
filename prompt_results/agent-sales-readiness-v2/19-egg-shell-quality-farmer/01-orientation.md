# Stage 1 — Orientation

**Question:** does `buildObservation` expose shell quality, housing tier and egg
sale terms before marketing?

## What the source shows

- `src/farmbench/engine/observe-views.ts#herdDetailView` publishes the poultry batch list, health and welfare band; hatch/layer state is in `state.livestock[].poultryCycle.batches` (bird count, shell quality).
- `src/farmbench/engine/housing.ts#getHousingGuide` returns `HOUSING_GUIDE_MATRIX` rows with the egg premium multiplier and provenance.
- `get_inventory` shows egg lots with grade, quantity and contamination share.
- `get_species_status` (`tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`) reports flock chores and floor-egg state.
- The sale result reports `eggShellQualityMultiplier` and `eggHousingPremium`.
- `get_food_safety_status` reports contaminated egg lots and the lawful disposal.

## Verdict

**Works.** The agent can see shell quality, housing tier and lot grade before
selling. No gap.

## Evidence

Source-verified: `engine/observe-views.ts#herdDetailView`,
`engine/housing.ts#getHousingGuide`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.

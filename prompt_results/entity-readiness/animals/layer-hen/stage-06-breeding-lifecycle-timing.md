# Stage 6 — Breeding and lifecycle timing (layer)

Intent: incubator egg → 21-day hatch → chick → pullet → laying hen → spent hen; forced molt is a timed intervention; 126-day and 540-day curves are distinct.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Incubator + 21-day hatch | source-verified | `poultry.ts#setIncubatorEggs:149`, `#advanceHatcheryNight:199`, `#placeChicks:269`; Night callers `labor-system.ts:694-695`. |
| Forced molt live | source-verified | `poultry.ts#startForcedMolt:368`, tool `tools/registry/poultry.ts:219`. |
| Production factor live | source-verified | `layerProductionFactor:446` → `livestock-tick-helpers.ts:353`, `species-husbandry.ts:242`. |
| Growth curves distinct | runtime-probed | `SPECIES_GROWTH_CURVES.layer` = birth 0.04, wean 0.5, **market 2.0**, mature 2.0, `daysToMarket:126`, FCR 2.2; `weightAtAgeKg('layer',126)=2`. `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.layer:70-75` = 540-day horizon, FCR 2.2, mortality 0.0002. |
| `survivorsAfterDays` | source-verified | `calibrated-livestock.ts:105` re-export with **no live caller** (grep only definition/tests) — advisory arithmetic. |

## Works
The 21-day seam and molt are real, reachable states; the two curves are separate constants as the prompt warns.

## Broken / drift
- Prompt says 1.8 kg market weight; shipped curve is **2.0 kg** (Low/Medium drift).
- `survivorsAfterDays` is advisory-only as suspected — not a live mortality authority (Low).

## Fix
Update the prompt/doc to 2.0 kg or change the curve with golden regeneration; either give `survivorsAfterDays` a live caller (e.g. cohort readout) or label it explicitly advisory.

**Regression:** positive `placeChicks` after exactly 21 days; negative placement before 21 days → rejection; molt before maturity → feed cost without eggs.

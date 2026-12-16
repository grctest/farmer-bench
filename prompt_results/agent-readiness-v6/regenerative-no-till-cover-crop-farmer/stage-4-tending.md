# Stage 4 - Tending

Verdict: **Fully functional**.

Goal: scouting, spray, fertilise, irrigate and amendment status change real variables; cover competition, slow N release and label/work-window gates apply. `graze_cover_crop` is not required for this no-livestock persona.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Scout | `scout_field` (`field-work.ts`), paid scouting records with noise bands (`scouting.ts`) | source-verified |
| Spray | `spray_field` -> spray work order; label gate `checkApplicationLabel` (`application-constraints.ts`), drift, REI, sprayer hygiene | source-verified |
| Fertilise | `fertilise_field` -> fertilizer work order; max-rate ceiling `FERTILIZER_MAX_RATE_LB_PER_ACRE`; MRTN guidance reads soil test | source-verified |
| Irrigate | `irrigate_field` -> `assertIrrigationOrderGates` (water rights/setbacks), burst gate | source-verified |
| Amendment effects | `amendmentUptakeFactor` multiplies crop quality in `createAgronomySystem`; `amendmentWaterFactor` prices water holding; `amendmentNitrogenCredit` reports slow N; all neutral with no record (`src/farmbench/engine/soil-amendments.ts`) | source-verified |
| Amendment status | `get_amendment_status` (`soil-amendments.ts` registry) with ignoredArgs echo |
| Cover competition | `intercropFactor` 0.6-0.97 for the first 60 days then 1 | source-verified |
| Work window | `assessWorkWindow` gates spray/harvest | source-verified |

## Gate Results

All applicable gates pass: each effect is a consumer of persisted state, and absent seams are neutral.

No findings at this stage.

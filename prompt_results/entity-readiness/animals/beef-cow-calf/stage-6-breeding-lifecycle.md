# Stage 6 — Breeding and lifecycle timing (beef cow-calf)

Intent: 450-day/BCS 2.5 gate, 283-day gestation, 343-day interval, sire EPDs, 540-day growth curve.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Breeding window | source-verified | `BREEDING_WINDOWS.cow = {minAgeDays:450, minConditionScore:2.5, gestationDays:283}` (`livestock-breeding.ts:36`); `advanceHerdGestation:233` calving after 283 d; `breedingReady:45-58`. |
| Calving interval | source-verified | `REPRODUCTION_CURVES`/`livestock-growth.ts:375` `targetCalvingIntervalDays:343`. |
| Genetics | source-verified | `selectionIndex:237` called at `livestock-genetics.ts:338`; `inbreedingCoefficient:258` called at `:325`; EPD fields in genetics records. |
| Growth curve | runtime-probed + source-verified | `SPECIES_GROWTH_CURVES.beef_cow_calf` = birth 35, wean 250, market 550, mature 650, 540 d, FCR 6, replacement 0.15, lifespan 2920 (`livestock-growth.ts:99-110`); matches prompt. |
| Horizon arithmetic | source-derived | 283 d gestation and 343 d interval both fit inside 365 d (~82/~22 d slack) — arithmetic from the constants, not a dispatcher result. |

## Works / gaps
Breeding/genetics are live and consequential; pregnancy persists across phase boundaries in state (`advanceHerdGestation`). No fixed-seed probe of calving within one run.

## Fix / regression
Add seeded breed-at-day-1 probe asserting calving before day 365. +: gestation completes in-run; −: below-age/BCS breeding rejected.

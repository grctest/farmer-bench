# Stage 6 — Breeding and lifecycle timing (broiler)

Intent: incubator egg → 21-day hatch → placeChicks → ~63-day grow-out to 3.5 kg; too early/late penalties.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Shared hatchery seam | source-verified | `poultry.ts#setIncubatorEggs:149`, `#advanceHatcheryNight:199`, `#placeChicks:269`; Night callers `labor-system.ts:694-695`. |
| Growth to 3.5 kg @ 63 d | runtime-probed | `SPECIES_GROWTH_CURVES.broiler` marketWeight 3.5, daysToMarket 63, FCR 1.8; `weightAtAgeKg('broiler',63)=3.5`; mortality 0.0007 from `calibrated-livestock.ts:67`. |
| `live_sale_only` timing | source-verified | `livestock-depth.ts#enterpriseDailyOutput:458-463` unitsPerDay 0 for meat enterprises; value realized at sale only. |
| Second batch | not re-probed | no dispatcher run; source shows hatchery seam reusable. |

## Works / gaps
Growth and hatchery arithmetic verified; too-early sale forfeits live weight by construction (sale weight from state). No fixed-seed proof that a second batch starts immediately after the first.

## Fix / regression
Add a seeded two-cycle probe. +: day 63 weight 3.5 kg, sale price realized once. −: day 21 sale yields far fewer lb.

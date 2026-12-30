# Stage 3 — Best and worst time to hire: seasonal capacity windows

Evidence class for this stage: **source-verified** only.

## Verdict

**Partially functional.** The seeded pool, weekly 0.85–1.15 variation, Gaussian booked share around peak week 6 with a 3-week spread, visible booked share and `CONTRACTOR_UNAVAILABLE` at exhaustion all exist. The capacity scan, however, only knows capacity: it never filters by the crop's planting window or soil temperature (F-05). The "best time" for the *agronomy* (cold soil, crusting, frost, late GDD loss, voided cover) is only published as separate window/deadline surfaces, not integrated into the contractor quote/scanner.

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Weekly pool seeded 30 × 0.85–1.15 | `contractorPoolCrewDays`: `Math.max(1, Math.round(base * (0.85 + 0.3 * draw)))` on the `contractors` stream keyed by year/day/service/week (`contractor-capacity.ts:162-183`) | source-verified |
| Peak week 6 | `PEAK_WEEK.plant = 6` (`:122`) | source-verified |
| 3-week Gaussian spread | `contractorBookedShare`: `weeksFromPeak = (week - PEAK_WEEK)/SEASON_SPREAD_WEEKS`, `seasonal = exp(-0.5 * weeksFromPeak²)`, `booked = seasonal * (0.55 + 0.45*noise)`, clamped 0..1 (`:191-216`) | source-verified |
| Booked share visible before committing | `contractorWeekQuote` publishes `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `index` (`:342-375`); `get_machinery_status` / `get_contractor_market` / `get_shared_market` / observation all publish those rows | source-verified |
| Peak exhaustion returns `CONTRACTOR_UNAVAILABLE` | `hire-contractor.ts` future path checks each week's `contractorAvailableCrewDays >= neededCrewDays` and returns `CONTRACTOR_UNAVAILABLE` with the week and needed/available days (`:598-639`); `bookContractor` returns the same code when `crewDays > availableCrewDays` (`contractor-capacity.ts:426-465`) | source-verified |
| Next bookable week | `nextAvailableWeekForService` scans 8 weeks of `contractorAvailableCrewDays` (`hire-contractor.ts:204-229`); `bookContractor` uses `nextWeekWithCapacityFor` over 8 candidate quotes (`contractor-capacity.ts:450-465`) | source-verified |
| Scan considers soil-temperature gate? | **No.** `nextWeekWithCapacity`/`nextWeekWithCapacityFor` take only remaining percentage / crew-days (`contractor-capacity.ts:257-297`). Nothing in the contractor surface reads `field.soil.temperatureC`, `plantingWindowsForCrop` or `calibratedPlantingCropForCrop`. A week with capacity but cold soil is still returned. | source-verified (gap F-05) |
| Too-cold / too-late agronomy still enforced by `plant_field` | `plantingSeedbedAssessment` warns below `coldGateC` and blocks at zero germination (`registry-work-order-planting.ts:206-231`, `1484-1516`); `plantingFrostAssessment` refuses `FROST_RISK`; completion applies `plantingDateYieldFactor`, `FINAL_PLANTING_VOID_FACTOR` (0.7) and frost-stand failure (`crop-completion.ts:846-905`) | source-verified |
| Planting-window deadline | `plantingWindowDeadlines` publishes `planting_window` deadlines with `enablingTool: 'plant_field'`, `lateTiers` and `finalPlantingRunDay` (`work-order-planning.ts:313-345`); published in observation `deadlines` (`observe.ts:5926-5930`, `6563`) | source-verified |

## Source-derived arithmetic

- Base pool: `round(30 × [0.85, 1.15])` = 26..34 crew-days per plant week.
- Booked share at peak (week 6): `seasonal = 1`, noise ∈ [0,1) → booked share ∈ [0.55, 1.0); with a low pool and high noise a 30-acre field (3 crew-days) can face `availableCrewDays < 3` → `CONTRACTOR_UNAVAILABLE`. The peak-week exhaustion path is therefore reachable from the published arithmetic (not runtime-probed).
- `contractorRate`: `min(2.5×base, ceil(base × (1+1.5×bookedShare²)/10)×10)` (`commercial-helpers.ts:16-29`) → 3,200¢ at 0% booked up to 8,000¢ at 100% booked.

## Gap (F-05)

The prompt's "verify the 9-week scan can find a slot that satisfies both the capacity and the soil-temperature gate" is only partly satisfiable: the agent can read a candidate week from the capacity scan and then check `fields[].soilTemperatureC` / `planting_window` deadline separately, but there is no combined scan and no forecast of soil temperature out to week 6. A slot found by `nextWeekWithCapacity` can therefore be agronomically unusable while the tool advertises it as "next available".

## Observations and recovery

- Every row publishes `peakWeek` in the observation (plant `nextAction: 'plant_field'`, `observe-views.ts:8460-8468`) and `nextAvailableWeek`/`nextWeekWithCapacity` in the two market read tools.
- Exhaustion notice names `get_contractor_market` (`observe-alerts.ts:5568`) so the rebooking path is discoverable.

# Stage 3 - Best and worst time to hire: seasonal capacity windows

Verdict: **Fully functional** for the capacity/price model; the soil-temperature part of the window is owned by the enabling order, not the hire (see DRL-01).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Seeded weekly pool | `contractorPoolCrewDays` draws `uniform(seed, 'contractors', yearIndex*365 + week*7, ...)` and returns `max(1, round(20 * (0.85 + 0.3 * draw)))`, i.e. 17-23 crew-days for `drill` | source-verified: `src/farmbench/engine/contractor-capacity.ts:121-148` |
| Gaussian demand around peak week 6 | `contractorBookedShare`: `weeksFromPeak = (week-6)/3`, `seasonal = exp(-0.5*x^2)`, `booked = seasonal*(0.55+0.45*noise)` clamped 0..1 | source-verified: `contractor-capacity.ts:150-176` |
| Peak exhaustion is visible | at share 1 the remaining pct is 0, `contractorWeekQuote.quotedRateCents` is 0 and `hire_contractor` returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` | source-verified: `contractor-capacity.ts:178-190,311-352,354-452`; `hire-contractor.ts:550-566` |
| Booked share is visible before committing | `get_machinery_status`/`get_contractor_market` publish booked crew-days, remaining pct, available crew-days, quoted rate and next week | source-verified: `src/farmbench/tools/registry/machinery.ts:459-512,1967-1975` |
| Price cannot buy crew-days | `bookContractor` reads `offeredRateCents` only to prove it cannot raise the rate; the available crew-days are capped at the physical free pool | source-verified: `contractor-capacity.ts:354-452`; `hire-contractor.ts:550-605` |
| Booking horizon | `startWeek > currentWeek + 7` is refused, i.e. weeks `currentWeek..currentWeek+7` = eight weeks, not the prompt's nine | source-verified: `hire-contractor.ts:495-520` (DRL-08) |
| Too early: cold soil / frost | `plant_field` warns below the crop cold gate, hard-refuses at zero predicted germination (`COLD_SEEDBED_ZERO_YIELD`) and hard-refuses frost risk without an override (`FROST_RISK`) | source-verified: `src/farmbench/tools/registry-work-order-planting.ts:1388-1410,1486-1509`; `src/farmbench/engine/varieties.ts:361-375` |
| Too late: season window | catalog planting window is advisory (`outside_catalog_window` warning); final planting day and GDD/harvest horizon are published by the planning helpers | source-verified: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`; `lat.md/scheduler.md:118` |
| 9-week scan satisfies capacity and soil gate | capacity scan is 8 weeks; the soil gate is not part of the scan at all - the agent must check field temperature separately before booking | source-verified: `hire-contractor.ts:495-520`; `registry-work-order-planting.ts:1387-1410` |

## Notes

- Peak week 6 is the same as `plant`, but `drill` has the smaller pool (20 vs 30 crew-days), so the tight-window claim is supported by the constants.
- The hire itself does not check soil temperature; a booking can be paid for a week in which the enabling `plant_field` will refuse on cold soil or frost. The booking then defers/forfeits unless the agent cancels in time.
- `PEAK_WEEK` is a calendar-week constant of the March-1 crop year, shared by both services; no per-year shift exists.

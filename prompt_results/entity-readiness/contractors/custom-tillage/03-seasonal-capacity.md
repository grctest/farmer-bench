# Stage 3 — Best and worst time to hire: seasonal capacity windows

**Verdict: Partial.** The seeded seasonal pool is real and the peak-week/zero-capacity behaviour is present, but the published availability figure is not capped at the physically free crew-days, so a trusted farm can be shown crew-days it cannot book.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 3.1 | Weekly pool = `max(1, round(30 × (0.85 + 0.3 × draw)))`, i.e. 26–35 crew-days for `till`, drawn per service/week/year | source-verified | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` L142–163; `#BASE_POOL_CREW_DAYS.till` L117 |
| 3.2 | NPC booked share is a Gaussian bell around week 5 with a 3-week spread, multiplied by `0.55 + 0.45 × noise`, clamped to 0–1 | source-verified | `#contractorBookedShare` L171–196; `#PEAK_WEEK.till` L101; `#SEASON_SPREAD_WEEKS` L107 |
| 3.3 | At peak week the share is 0.55–1.0, so remaining capacity is 0–45%; at week 0 it is ~0.14–0.25, i.e. 75–86% remaining | source-verified (arithmetic) | same formulas, `weekIndex = 0` vs `5` |
| 3.4 | Zero remaining capacity is reported as `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`/`remainingCapacityPct`, not a crash | source-verified | `#bookContractor` L363–436; `hire-contractor.ts` L558–578, L726–746 |
| 3.5 | A higher offered rate cannot create crew-days: `bookContractor` never reads `offeredRateCents`; the handler charges the published quote and echoes the ignored offer | source-verified | `bookContractor` L363–436 (no use of `options.offeredRateCents`); `hire-contractor.ts` L586–612 |
| 3.6 | The booking horizon is 8 weeks inclusive (`startWeek > currentWeek + 7` refused); `nextWeekWithCapacityFor` scans at most the supplied 8 quotes | source-verified | `hire-contractor.ts` L496–538, L172–197; `bookContractor` L420–429 |
| 3.7 | The market view's `availableCrewDays` is `floor(adjustedRemaining/100 × pool)` **without** the physical cap that `bookContractor` applies through `contractorAvailableCrewDays` | source-verified | `src/farmbench/tools/registry/machinery.ts#contractorMarketView` L472–474; `contractor-capacity.ts#contractorAvailableCrewDays` L464–477; `#bookContractor` L397–401 |
| 3.8 | `nextAvailableWeek` in the market view is the first week with `availableCrewDays >= 1`, not the requested crew-days | source-verified | `machinery.ts` L490–495 |
| 3.9 | Untrafficable (frozen/saturated) ground refuses a till hire before any booking | source-verified | `hire-contractor.ts` L318–332; `src/farmbench/engine/soil.ts#soilTrafficabilityReason` L466–476, `#isTrafficable` L683–686 |
| 3.10 | In shipped seed profiles most non-trafficable days are freeze-driven, so early hiring is the wet/frozen risk and late hiring misses the planting window | source-verified / historical | `lat.md/weather.md` L80 (documented); `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` L404, `TRAFFICABILITY_MAX_WFPS` L412 |

## Full trace

- **Public tool/action and exact schema.** `get_machinery_status` (`action: 'status'`, phase `*`), `get_contractor_market` (phase `*`), `get_shared_market` (`service` enum), `get_contractor_rate` (`service`, optional `weekIndex`); booking through `hire_contractor` (`M/A/E`).
- **Registration and availability predicate.** All reads are unconditional; the hire is gated by `externalLaborAllowed`.
- **Handler.** `contractorMarketView` (`machinery.ts`) and `sharedMarketReport` (`foundation.ts`) for reads; `hireContractorToolEntry` for the booking.
- **Engine mutation.** No mutation on reads. Booking evaluates `bookContractor` against `contractorPoolCrewDays`/`contractorBookedShare`.
- **Scheduler/Night caller.** Booked capacity is held in `state.scheduled`; `settleDueContractorBookings` consumes it at Night.
- **Persisted state and invariants.** Pool/share are pure seeded derivations (not persisted). Agent bookings persist as `contractor_booking` items with `quantity` crew-days; `assertScheduledItems` validates them.
- **Observation/alert.** `get_machinery_status`/`get_contractor_market` publish 8 weeks with `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays`, `nextAvailableWeek`; the observation block also publishes `peakWeek: 5` (`src/farmbench/engine/observe-views.ts` L5769–5775).
- **Ledger/NAV.** None on reads.
- **Exact source symbol.** `contractorPoolCrewDays`, `contractorBookedShare`, `nextWeekWithCapacityFor`, `contractorAvailableCrewDays`.
- **Evidence class.** source-verified.

## Assessment

- **Best window.** Week 5 is the demand peak: pool 26–35 crew-days, NPC share 0.55–1.0, price 3,640–6,250¢/acre. The cheapest till is early (week 0: 2,580–2,740¢/acre) but the field is more likely frozen/saturated; by week 8 the price is 2,920–3,890¢/acre and the pool is less contested.
- **Worst window.** Peak week with a high noise draw: remaining 0% → `CONTRACTOR_UNAVAILABLE`; even at 10% remaining, a 40-acre job (4 crew-days) may not fit.
- **Price cannot buy capacity.** Confirmed: the offered rate is validated but discarded, and the success test uses only the seeded pool and this farm's booked days.
- **Nine-week scan.** No source symbol implements a 9-week horizon; the published surface and the booking gate are both 8 weeks (`weekCount = 8`, `startWeek ≤ currentWeek + 7`). See [verification.md](verification.md).

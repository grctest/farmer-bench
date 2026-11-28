# Stage 4 — First booking

Does `bookContractor` commit a reservation and deduct crew days from the shared pool?

## Intent (docs)

`lat.md/machinery-labor.md#...`: `bookContractor` reserves crew days; `applyContractorBookings` posts bookings.

## Source-verified

- `src/farmbench/engine/contractor-capacity.ts#bookContractor:352-406` returns `{ok:true, booking:{service,weekIndex,crewDays,rateCents,cancellationPenaltyCents,locked:true}}` when the request fits the physically free pool. **[source-verified]**
- Live tool path writes a `contractor_booking` row into `state.scheduled` with `productId`, `dueDay`, `dueYearIndex`, `contractorSpec` and `amountCents`, so subsequent quotes see the drawdown via `bookedCrewDaysForWeek`. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`bookContractor({seed:'1', service:'combine_harvest', weekIndex:5, crewDays:1000, bookedCrewDays:0}) → {ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek:null, remainingCapacityPct:100}` — the pool bound is enforced even at 100% remaining percentage.

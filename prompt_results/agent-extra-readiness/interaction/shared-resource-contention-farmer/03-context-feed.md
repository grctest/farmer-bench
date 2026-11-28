# Stage 3 — Context feed

Does `contractorContext` accumulate prior bookings' drawdown and hand it to `bookContractor`?

## Intent (docs)

`lat.md/machinery-labor.md#...`: standing changes queue priority, never headcount; capacity is capped at physically free crew-days.

## Source-verified

- `tools/registry/machinery.ts#contractorContext:525-532` returns `{bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex), contractorScore: getCounterpartyReputation(state,'contractor').score}`. **[source-verified]**
- `contractor-capacity.ts#bookContractor:366-383` takes `bookedCrewDays` and caps availability with `physicalFreePct` so no farm can book more than the pool holds. **[source-verified]**

## Verdict

**Works within the booking year.** The year filter in `bookedCrewDaysForWeek` is the gap (F1); the drawdown feed itself is live.

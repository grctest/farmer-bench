# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Rate curve | `contractorRate(12000, remaining)` = base*(1+1.5*booked^2) capped at `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (`src/farmbench/engine/commercial-helpers.ts:13-26`) | source-verified |
| Booking is capacity-checked | `bookContractor` refuses `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek` (`contractor-capacity.ts`; `nextWeekWithCapacityFor`) | source-verified |
| Offered rate cannot create crews | `offeredRateCents` is accepted only to demonstrate that paying more does not raise capacity (`lat.md/machinery-labor.md`) | source-verified (documented) |
| Standing only re-prioritises | `reputationAdjustedContractorCapacityPct` = 0.8 + score/250, capped at physically free crew-days (`contractor-capacity.ts`) | source-verified |

## Trace

- Handler: `bookContractor`, `contractorQuotedRateCents`
- Mutation: crew-day bookings
- Symbols: `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE`, `reputationAdjustedContractorCapacityPct`
- Class: source-verified

## Assessment

Pass: rates are state-derived and a caller cannot buy capacity.

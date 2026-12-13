# Verification - shared-resource contention farmer

## Fixed setup

- Project: `/workspace/farmer-bench`, current working tree.
- Seed and horizon for any future probe: `--seed 1`, 365 days / 1,460 ticks.
- Ruleset: forced `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening: canonical `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`).
- Runtime: **not re-probed**.

## Verified (source-verified)

| Claim | Evidence |
|---|---|
| Seeded per-service weekly pool | `src/farmbench/engine/contractor-capacity.ts:121-142`; base table `:89-99` |
| NPC demand curve | `contractor-capacity.ts:73-86`, `:150-175` |
| Remaining-capacity math | `contractor-capacity.ts:178-189`, `:479-491` |
| Reputation factor and physical cap | `contractor-capacity.ts:440-453`, `:499-514`; `:385-395` |
| Booking allocator rejects over-pool requests | `contractor-capacity.ts:354-431` |
| Offered rate cannot create crews | `contractor-capacity.ts:346-365` |
| Live booking callers | `src/farmbench/tools/registry/machinery/hire-contractor.ts:544-554`, `:711` |
| Context accumulation from persisted bookings | `hire-contractor.ts:108-146`; callers `:157`, `:181`, `:510`, `:548`, `:693`, `:711`; `machinery.ts:476` |
| Year filter is the session clock year | `hire-contractor.ts:114-117` vs `:489-493` |
| Booking horizon and overlap/count bounds | `hire-contractor.ts:437-460`, `:479-530` |
| Cancellation tool and single 25% rule | `src/farmbench/tools/registry/machinery.ts:1994-2055`; `contractor-capacity.ts:456-476` |
| Forfeiture settlement | `src/farmbench/engine/coop-system.ts:582-640` |
| Duplicate cancellation constant | `coop-system.ts:562`; `tests/unit/w4-marketing.test.ts:236` |
| Booking-row display uses year 0 / single booking | `src/farmbench/engine/observe-views.ts:4751-4785`, `:4815-4821` |
| Market tool display uses live year and context | `machinery.ts:455-508`, `:1957-1980` |

## Not verified

- Any runtime booking sequence, pool exhaustion or oversubscription.
- The 365-day season effect.
- The actual cash/standing outcome of a cancellation.
- Whether the future-year oversubscription is reachable under the horizon rule (it needs a start day earlier in the year than the booking week, i.e. a December booking for January).

## Queries used

```
rg "bookContractor|contractorPoolCrewDays|contractorContext|bookedCrewDaysForWeek|cancellationPenalty" src tests
rg "CONTRACTOR_CANCELLATION_PCT|CONTRACTOR_BOOKING_CANCELLATION_PCT" src tests
rg "contractor_booking" src/farmbench/tools src/farmbench/engine
rg "settleBookingForfeiture" src
rg "contractorWeekQuote" src
```

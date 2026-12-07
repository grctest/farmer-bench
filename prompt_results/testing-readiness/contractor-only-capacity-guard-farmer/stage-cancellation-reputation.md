# Stage: cancellation and reputation

Docs: `lat.md/machinery-labor.md#Contractor capacity`,
`lat.md/community-welfare.md#Counterparty reputation`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `cancel_contractor_booking` (`machinery.ts:1955`) |
| Reachable | Yes | registered; phase M/A/E |
| Executed | Yes | handler removes the booking via `settleBookingForfeiture` (`coop-system.ts:578`) |
| Effective | Yes | 25% penalty charged once; capacity freed |
| Observable | Yes | `CONTRACTOR_BOOKING_FORFEITED` notice + `get_reputation` |
| Settled/durable | Yes | booking removed from `state.scheduled`; ledger posted |
| Repeatable/economical | Yes | penalty derived from locked cost |

## Per-stage trace

- **Tool/schema:** `cancel_contractor_booking` with `bookingId`.
- **Handler:** looks up the booking, checks cash for the penalty, calls
  `settleBookingForfeiture` (`machinery.ts:1961-2000`).
- **Engine mutation:** `cancellationPenaltyFromCostCents` =
  `cancellationPenaltyCents(lockedCost, 1)` =
  `round(lockedCost * 1 * 0.25)` (`contractor-capacity.ts:456-476`).
- **Persisted state:** the booking is filtered out (`coop-system.ts:615-617`),
  so `bookedCrewDaysForWeek` no longer counts it and capacity is released.
- **Reputation:** cancelling adjusts contractor reputation by **-3**
  (`coop-system.ts:630-633`); an honoured job adjusts by **+2**
  (`hire-contractor.ts:1136-1150`).
- **Capacity effect of reputation:** `reputationAdjustedContractorCapacityPct`
  = `remainingPct * (0.8 + score/250)`, clamped (`contractor-capacity.ts:499-514`).
  At score 50 the factor is 1.0; at 0 it is 0.8; at 100 it is 1.2 (still capped
  at physically free crew-days by `bookContractor`).
- **Observation:** `get_reputation` reports the contractor counterparty
  (`community.ts:411`); `get_contractor_market` reports `contractorScore`
  (`machinery.ts:1943`).
- **Source symbol:** `src/farmbench/engine/coop-system.ts#settleBookingForfeiture`,
  `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct`.
- **Evidence class:** source-verified.

## Notes

- The penalty is charged exactly once because the booking is removed and the
  forfeiture notice id is derived from the booking id (`coop-system.ts:621`).
- An unaffordable forfeiture still docks standing but never posts a negative
  cash balance (`coop-system.ts:587-614`).
- Lapsed/expired bookings also forfeit 25% and -3 standing
  (`coop-system.ts:987-1039`).

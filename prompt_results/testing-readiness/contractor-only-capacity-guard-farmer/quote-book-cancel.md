# Quote, book, crew-day pool, non-overlap and cancellation

Fixed-seed (`1`) dispatcher probe with zero owned machines. Evidence classes:
`runtime-probed` for observed numbers, `source-verified` for code paths,
`doc-verified` for the published design claims.

## What the docs promise

- `lat.md/machinery-labor.md#Contractor capacity`: the pool is a seeded physical
  weekly crew-day pool per service (`BASE_POOL_CREW_DAYS` 24 combining, 40
  spraying, 60 hauling, 12 tiling, …), varied 0.85–1.15 on a seeded draw;
  demand follows a bell curve around `PEAK_WEEK`; the quoted rate rises as the
  pool empties toward `CONTRACTOR_RATE_CEILING_MULTIPLE`.
- `bookContractor` is the anti-exploit: an `offeredRateCents` never creates
  crew-days; zero remaining capacity returns `CONTRACTOR_UNAVAILABLE` with a
  capacity-verified `nextAvailableWeek`.
- `CONTRACTOR_CANCELLATION_PCT` is `0.25`, forfeited on a locked booking
  cancelled before use.
- `applyContractorBookings` is the pure booked-share drawdown (posts nothing).
- `lat.md/finance.md`: every money movement is a balanced posting; custom work
  settles through `settleDueContractorBookings`.

## Observed results (seed 1)

### Quote and book

`get_contractor_market` week 0, zero bookings, score 50:

| Service | pool crew-days | seeded booked | remaining % | quoted ¢/ac | available crew-days |
|---|---|---|---|---|---|
| `till` | – | – | 38.46 | 3930 | 9 |
| `baling` | – | – | 45.45 | 2030 | 15 |
| `plant` | – | – | 40.21 | 4920 | 10 |
| `tiling` | – | – | 45.45 | 17360 | 6 |
| `combine_harvest` | – | – | 45.45 | 5070 | 11 |

Booking a 40-acre `combine_harvest` window (`startDay 40`, `endDay 47`, week 5):

- `bookingId` `CONTRACTOR-combine_harvest-0-F-001-40-1`
- `crewDays` 4 (`ceil(acres / 10)`), `lockedCostCents` 140000
- `quotedRatePerAcre` 3500, `ratePerAcre` 3500
- `cancellationPenaltyCents` 35000 (25%)

Capacity drawdown is visible to the read tools: same-week `bookedCrewDays`
0→2 and quoted rate 5070→5300 on booking; after cancellation `bookedCrewDays`
returns to 0 and the quote is 5100 (still above the pre-booking 5070 because the
cancel docked contractor standing by 3).

Non-overlapping windows are enforced:
- a second `bookOnly` booking overlapping days 40–47 returns `WINDOW_OVERLAP`
  (`src/farmbench/tools/registry/machinery/hire-contractor.ts`, overlap check
  against `state.scheduled` contractor rows on absolute days).
- same-day `startDay` is rejected (`VALIDATION_ERROR`), `cancellationPct` other
  than `0.25` is rejected, and a booking beyond the eight-week horizon returns
  `CONTRACTOR_UNAVAILABLE`.

### Quote ≠ charge

The published market quote is computed from the reputation- and NPC-arena-
adjusted remaining capacity (`contractorAdjustedRemainingPct` in
`get_contractor_market` / `get_contractor_rate`), while `bookContractor` prices
the job from the **unadjusted** seeded `quote.remainingCapacityPct`
(`src/farmbench/engine/contractor-capacity.ts#bookContractor`). Using the same
week-0 state:

| Service | market quoted ¢/ac | charged ¢/ac | delta |
|---|---|---|---|
| `till` | 3930 | 2590 | −1340 |
| `baling` | 2030 | 1400 | −630 |
| `plant` | 4920 | 3270 | −1650 |
| `combine_harvest` | 5070 | 3500 (week 5) | −1570 |
| `tiling` | 17360 | 17360 | 0 |

`tiling` matches because `tilingRatePerAcre` recomputes the rate with
`contractorAdjustedRemainingPct`. Every other service charges a lower rate than
the one the agent is shown. The booking gate does use the adjusted capacity, so
the divergence is in price only — the agent is under-charged relative to the
published quote, which breaks the "quote = charge" invariant the prompt asks to
verify ("honouring quoted rates").

### Cancellation and postings

- `cancel_contractor_booking` on the locked booking returned `penaltyCents`
  35000, `cancellationPct` 0.25, matching
  `cancellationPenaltyFromCostCents(140000)` / `cancellationPenaltyCents`.
- Exactly one balanced ledger posting was added
  (`contractor_expense` debit 35000 / `cash` credit 35000). A second cancel
  returned `UNKNOWN_BOOKING` and added no posting (once-keyed guard
  `contractor_booking_forfeiture:<bookingId>` in
  `src/farmbench/engine/coop-system.ts`).
- Contractor standing moved −3 on cancellation (`CONTRACTOR_BOOKING_CANCEL_STANDING`).
- `applyContractorBookings` is pure and posts nothing (source-verified); actual
  cash settlement happens in `hire_contractor` (immediate) or
  `settleDueContractorBookings` at Night (booked window).

### Dead booking-expiry path (source-verified)

Booked windows that miss their `endDay`, or are left unused past the deferral
cap, forfeit 25% and dock contractor standing through
`settleDueContractorBookings` + `settleBookingForfeiture`.

## Tool-surface defect blocking `get_contractor_rate`

`get_contractor_rate` is registered (`src/farmbench/tools/registry/markets.ts:382`)
and the handler reads `service`/`operation` and `weekIndex`. The published tool
schema is a generated read-tool schema that drops both keys:

- `invokeTool(session, 'get_contractor_rate', { service: 'combine_harvest', weekIndex: 0 })`
  → `VALIDATION_ERROR` ("must NOT have additional properties").
- `invokeTool(session, 'get_contractor_rate', {})` → `UNKNOWN_SERVICE` (`service: ""`).
- Calling the handler directly with `{service:'combine_harvest', weekIndex:5}`
  returns `OK` with `rateCents: 5070, remainingCapacityPct: 45.45`.

So the quote tool is effectively unreachable through the dispatcher for the
arguments it documents; only `get_contractor_market` works.


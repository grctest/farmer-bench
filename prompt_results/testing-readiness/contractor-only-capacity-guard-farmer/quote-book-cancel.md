# Quote, book, and cancel

Docs: `lat.md/machinery-labor.md#Contractor capacity`,
`lat.md/events-markets.md`, `lat.md/finance.md#Ledger`.
Source: `src/farmbench/engine/contractor-capacity.ts`,
`src/farmbench/tools/registry/machinery/hire-contractor.ts`,
`src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking`,
`src/farmbench/tools/registry/markets.ts#get_contractor_rate`,
`src/farmbench/engine/coop-system.ts#settleBookingForfeiture`.

## Pool and quote - source-verified + runtime-probed

- `CONTRACTOR_SERVICE_IDS` (`contractor-capacity.ts:27`) is a closed set of nine
  services with labels and enabling tools. `BASE_POOL_CREW_DAYS` (`:110`) is
  per service (combine 24, spraying 40, hauling 60, tiling 12, baling 30,
  trucking 50, till 30, plant 30, drill 20), varied 0.85-1.15 by a seeded
  weekly draw in `contractorPoolCrewDays` (`:142`).
- `contractorBookedShare` (`:171`) draws NPC demand as a seeded bell curve
  around `PEAK_WEEK` (`:94`) over `SEASON_SPREAD_WEEKS = 3` (`:107`).
  `contractorQuotedRateCents` (`:213`) feeds `contractorRate`, rising
  quadratically with booked share toward `CONTRACTOR_RATE_CEILING_MULTIPLE`
  (2.5x).
- Runtime `get_contractor_market` with no arguments on seed 1 returned
  `weekCount: 8` with per-service rows carrying `poolCrewDays`, `bookedCrewDays`,
  `remainingCapacityPct`, `baseRateCents`, `quotedRateCents`,
  `availableCrewDays` and `quotedRateCentsPerAcre` (e.g. combine week 0:
  pool 25, available 25, quote 3,500c/acre).

## Caller offers cannot buy capacity - source-verified

`bookContractor` (`:363`) accepts `offeredRateCents` only to prove it changes
nothing; `hire_contractor` refuses an offer below the quote and echoes an
above-quote offer as ignored, then charges the state-derived quote
(`hire-contractor.ts`, immediate and booked branches). Runtime booked spraying
was quoted and locked at 900c/acre with no offer supplied.

## Booking - runtime-probed

Play session, seed 1, `hire_contractor {service:'spraying', fieldId:'F-001',
startDay:10, bookOnly:true}`:

```
booked: true, bookingId: CONTRACTOR-spraying-10-1, acres: 40,
startDay: 10, endDay: 17, crewDays: 4, quotedRatePerAcre: 900,
lockedCostCents: 36000, weekIndex: 1, remainingCapacityPct: 100,
cancellationPct: 0.25, cancellationPenaltyCents: 9000
```

The booked branch appends a `contractor_booking` scheduled item with
`amountCents = lockedCostCents`; no cash moves at booking. The item is settled
by `coop-system.ts#settleDueContractorBookings` on its absolute due day
(`yearIndex * 365 + day`), which posts the locked cost once (notice-keyed,
deferring up to 3 times on insufficient cash and expiring stale/window-missed
bookings with the same 25% forfeiture).

Non-overlapping windows are enforced (`WINDOW_OVERLAP` against an existing
booking for the same service and field), same-day hire is refused, and the
eight-week horizon is enforced (`CONTRACTOR_UNAVAILABLE` beyond it).

## Cancellation - runtime-probed

`cancel_contractor_booking {booking_id:'CONTRACTOR-spraying-10-1'}` returned:

```
penaltyCents: 9000, cancellationPct: 0.25, lockedCostCents: 36000
```

`settleBookingForfeiture` (`coop-system.ts:740`) posts one
`contractor_expense`/`cash` entry for the penalty (or an uncovered obligation
when cash is short), removes the scheduled item, emits one
`CONTRACTOR_BOOKING_FORFEITED` notice and applies contractor standing `-3`.
A replay finds no booking and returns `UNKNOWN_BOOKING`, so the penalty is
once-only. Reputation readout after the hire+cancel sequence was score 49
(`50 + 2` honoured `- 3` cancelled).

## Quote tool is not expressible - runtime-probed

`get_contractor_rate` is registered (`markets.ts:297`) and its handler reads
`service`/`operation` (`:305-306`), but the provider schema generated for it
has only `cursor, days, from_day, limit, rate_card_id, to_day, year_index,
zone_id, dry_run`. A play call with `{"service":"combine_harvest"}` was refused:

```
{"ok":false,"code":"VALIDATION_ERROR","data":{"tool":"get_contractor_rate",
 "issues":[{"path":"","message":"must NOT have additional properties"}]}}
```

`service` is not in `COMMON_TOOL_ARG_KEYS` and only `get_shared_market`
declares it in `src/farmbench/tools/input-schema-fallbacks.ts`. The same read is
available through `get_contractor_market` and `hire_contractor` responses, so
the impact is a dead advertised tool, not a missing capability.

## Verdict

**Guarded** for booking, pricing and cancellation: the pool is physical, the
quote is state-derived, the offer cannot change the price, the 25% term is
enforced once, and standing moves on both honour and cancellation.

# Stage: market and booking

Design intent read from `lat.md/machinery-labor.md` (Contractor capacity,
Acquisition and auctions), `lat.md/engine-support.md` (Commerce and friction),
`lat.md/scheduler.md` (Capacity, Work orders) and `lat.md/events-markets.md`
(Market rhythm and service prices).

## The pool is physical and seeded

`src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` (lines
89-99) publishes a per-service weekly pool: combining 24, spraying 40, hauling
60, tiling 12, baling 30, trucking 50, till 30, plant 30, drill 20.
`#contractorPoolCrewDays` (121-142) draws `uniform(seed, 'contractors',
yearIndex*365 + weekIndex*7, rngPhaseCoordinate(yearIndex, 'Morning',
service, String(weekIndex)), 0)` and returns
`max(1, round(base * (0.85 + 0.3 * draw)))` - a known 0.85-1.15 band, never a
caller-settable number.

NPC demand is a seeded bell around `#PEAK_WEEK` (73-83: combining 30,
spraying 16, till/plant/drill 5-6, hauling/trucking 31) with
`#SEASON_SPREAD_WEEKS = 3` in `#contractorBookedShare` (150-175):
`seasonal = exp(-0.5 * ((week - peak)/3)^2)`, then
`booked = seasonal * (0.55 + 0.45 * noise)`, clamped to 0..1.
`#contractorRemainingCapacityPct` (178-189) is
`clamp(100 * (1 - bookedCrewDays/poolCrewDays), 0, 100)`.

## The rate curve

`src/farmbench/engine/commercial-helpers.ts#contractorRate` (16-29) is
`base * (1 + 1.5 * booked^2)`, rounded up to a whole 10 cents and capped by
`#CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`. At 0% booked the rate is exactly the
base; at 50% booked it is 1.375x; at 100% booked it hits the 2.5x ceiling. A
zero remaining percentage throws `RangeError('CONTRACTOR_UNAVAILABLE')`, which
is why `#contractorWeekQuote` (311-344) publishes `quotedRateCents: 0` when the
pool is empty instead of calling the curve.

## Standing is a pricing/allocation signal

`#reputationAdjustedContractorCapacityPct` (499-514) is
`round(remaining * (0.8 + score/250) * 100)/100`, clamped 0..100. Neutral
score 50 is exactly 1.0, score 0 is 0.8, score 100 is 1.2.
`src/farmbench/engine/reputation.ts#COUNTERPARTY.contractor` (line 34) is the
key; `getCounterpartyReputation` (144-155) defaults to 50 for an unseen
counterparty. The doc comment is explicit that this changes queue priority,
not headcount, and `#bookContractor` (385-395) enforces that with a
`physicalFreePct` cap on crew-days.

## Booking mechanics

`src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`
(order 72, phase `M/A/E`, `available: externalLaborAllowed`):

- A service is mandatory (211-239); unknown services return
  `UNKNOWN_SERVICE` with the valid list.
- `bookOnly` requires a future `startDay` (240-253); immediate `plant`/`drill`
  is refused with `ENABLING_TOOL_REQUIRED` (254-276).
- `acres` defaults to field acres and may not exceed them (341-361); the
  charge always uses `field.acres` (362-364).
- Booked path (371-700): `startDay` must be 1..365, not today, `endDay` in
  `startDay..365` (388-429); windows for the same service on the same field
  may not overlap (`WINDOW_OVERLAP`, 430-461); a caller `cancellationPct` other
  than 25 is refused (462-477); at most
  `FOUNDATION_BOUNDS.maxContractorTerms = 32` bookings (478-487,
  `state/foundation-seams.ts:16`).
- A booking more than eight weeks out is refused with
  `CONTRACTOR_UNAVAILABLE` and a horizon hint (495-530).
- `crewDays = max(1, ceil(acres/10))` (493, 702).
- The booking stores `amountCents = ratePerAcre * acres`,
  `productId = service`, `quantity = crewDays`, `supplierId = fieldId`,
  `effectKind: recorded_only | field_effect`, `weekIndex` and a written
  `contractorSpec` (633-665). No cash moves at booking time.
- Over-market offers are echoed as `ignoredArgs` and the published quote is
  charged (594-604); below-quote offers are refused (578-593).

`src/farmbench/engine/scheduler/work-orders.ts` and the planting path consume
the booking id; see [stage-work-order-settlement.md](stage-work-order-settlement.md).

## Quote surfaces disagree

Three read paths publish contractor rates and they do not return the same
number:

- `src/farmbench/tools/registry/markets.ts#get_contractor_rate` (order 38,
  282-343) returns the raw `contractorWeekQuote` with no own-booking drawdown
  and no reputation adjustment.
- `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (459-509)
  and the observation `contractor.quotes` in
  `src/farmbench/engine/observe-views.ts` (around 4940-5060) apply
  `contractorAdjustedRemainingPct` with `contractorContext`.
- `#hire_contractor` charges the adjusted rate.

Tiling is worse: the machinery market view publishes
`tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM) = 95,000` cents/acre
(`machinery.ts:439-450`, `tile-drainage.ts:69-75,143-157`) while hire charges
`contractorRate(12,000, remaining)` - 12,000 to 30,000 cents/acre. Recorded as
F-09-05.

## Recorded reference values (source-derived, not re-probed)

| Item | Value | Source |
|---|---|---|
| Cancellation share | 25% of locked cost | `contractor-capacity.ts:102` |
| Rate ceiling | 2.5x base | `commercial-helpers.ts:13` |
| Weekly pool band | 0.85-1.15 x base | `contractor-capacity.ts:141` |
| Booking record cap | 32 | `foundation-seams.ts:16` |
| Booking horizon | 8 weeks | `hire-contractor.ts:495-530` |
| Crew-days per booking | `ceil(acres/10)` | `hire-contractor.ts:493` |

Per-week pool counts and quotes are seed-dependent BLAKE2b draws; they cannot be
computed without executing the RNG, which this source-only audit did not do.

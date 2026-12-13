# Findings and fixes

Ranked by severity. Every finding is source-verified; no runtime probe was run,
so "observed" values are code constants or formula-derived. See
[verification.md](verification.md) for the classification method.

Summary: 2 High, 4 Medium, 3 Low.

---

## F-09-01 - High - A zero-owned-machine farm cannot complete contractor planting

**Area:** work-order completion / dead end.

**Evidence:** `hire_contractor` stores a booked `plant`/`drill` window with its
booking id (`src/farmbench/tools/registry/machinery/hire-contractor.ts:371-699`,
spec at 647-665). The documented enabling call is `plant_field` with that id
(`hire-contractor.ts:199`, `registry-work-order-planting.ts:196-283,715-723`).
But `plant_field` routes through `maybeActivateCropWorkOrder(..., {
requireRunnable: true })` (`registry-work-order-planting.ts:1599-1601`), which
calls `bindRunnableCropWorkOrder`
(`src/farmbench/tools/registry-work-order-zones.ts:269`). That function
enumerates only `state.machinery.machines` and, with an empty fleet, returns
`NO_CAPABLE_EQUIPMENT` (function tail). The booking id never waives the bind.
Night settlement then waits for a completed `plant_field` order carrying the
booking id (`src/farmbench/engine/coop-system.ts:790-802,1202-1208`) and
forfeits 25% after three deferrals.

**Why it matters:** planting is the first operation of every season, so the
"contractor-only" alternate path is not usable for the core lifecycle even
though the market quotes and books it.

**Exact fix:** in `bindRunnableCropWorkOrder`
(`src/farmbench/tools/registry-work-order-zones.ts`), before the owned-fleet
loop, resolve `order.effectData?.bookingId` against
`state.scheduled` for a `contractor_booking` whose `productId` is
`plant`/`drill`, whose `supplierId` is `order.fieldId`, and whose window covers
the clock. If it matches, call `activateOperationWorkOrder` with
`machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'` (the same sentinel the
inline hire path uses) and return its view; keep the booking id on the order so
Night settlement still matches it. Alternatively accept a valid booking id in
`activateCropWorkOrderCore` (`registry-work-orders.ts:2485`) as a machine/operator
substitute. Do not weaken the no-booking path.

**Regression scenarios:**
- Positive: zero-machine farm books a plant window for field F, calls
  `plant_field` inside the window with the booking id; order becomes active,
  seed is consumed, and Night settlement plants the stand and charges once.
- Negative: the same call with a booking id for a different field or an expired
  window still returns `UNKNOWN_BOOKING`/`BOOKING_WINDOW_CLOSED`; a farm with
  owned machines and no booking behaves exactly as today.

---

## F-09-02 - High - Immediate contractor spraying bypasses label, stage, buffer and inventory gates

**Area:** quote/book -> completion.

**Evidence:** the gated spray path runs `checkZoneSprayBlocks`,
`checkStandardSprayBlocks` and `applySprayLabelChecks`
(`src/farmbench/tools/registry-work-orders.ts:2041-2108`). Contractor spraying
calls `applySprayWorkOrder` directly
(`hire-contractor.ts:1039-1045`), and `applySprayWorkOrderCore`
(`src/farmbench/engine/crop-operations.ts:852-960`) consumes whatever product
inventory exists without refusing a shortfall. No work-window, PPE or
operator-certification check runs on this path either.

**Why it matters:** the benchmark's compliance model treats label gates as
authoritative; a paying agent can evade PHI/REI/plant-back/buffer/stage/rate
checks - and even spray with zero inventory - by hiring a contractor instead of
booking a work order.

**Exact fix:** extract the label pipeline currently embedded in
`createSprayWorkOrder` into a shared guard (for example
`sprayApplicationGuard(state, field, productId, rateLPerAcre, zones, seed,
operatorId, ticket)` in `src/farmbench/tools/work-order-label-checks.ts`) and
call it from `hire-contractor.ts` before `applySprayWorkOrder`; refuse with the
same `LABEL_VIOLATION` payload. Add an inventory check in
`applySprayWorkOrderCore` that refuses when available litres are below
`quantityL` (or make the contractor path require the same product-lot gate as
the work-order path).

**Regression scenarios:**
- Positive: contractor spray during an active REI or with a rate above the
  label returns `LABEL_VIOLATION`, posts no ledger entry and leaves the field
  unchanged.
- Negative: a legal contractor spray still applies and charges exactly once;
  an owned-machine spray's result is byte-identical.

---

## F-09-03 - Medium - Immediate contractor hires do not persist a capacity drawdown

**Area:** capacity / booking.

**Evidence:** every capacity check reads `bookedCrewDaysForWeek`
(`hire-contractor.ts:105-132`), which sums **scheduled** `contractor_booking`
items only. The immediate path (`hire-contractor.ts:701-734`) checks the pool,
performs the work and returns - it never appends a scheduled item (compare the
booked path at 666-699). Repeated immediate hires in the same week therefore
each see the same remaining pool, and the seeded pool can be oversubscribed.

**Why it matters:** the pool is documented as physical ("cannot be bought
away"); without a persisted drawdown the guard is only per-call.

**Exact fix:** persist a once-keyed drawdown record for immediate work, e.g.
`extendedSystems.contractorDrawdown[workOrderId] = {service, weekIndex,
yearIndex, crewDays}`, written in the immediate path and added by
`bookedCrewDaysForWeek` to its scheduled sum. Keep settlement reading only
`contractor_booking` items so a drawdown row can never be charged or forfeited
twice. Mirror the same read in `contractorContext` so the market view and the
booking check agree.

**Regression scenarios:**
- Positive: two immediate combine hires on one field in the same week show a
  lower remaining capacity for the second and refuse when the pool is exhausted.
- Negative: the following week's quote is unchanged, and a booked window still
  settles exactly once.

---

## F-09-04 - Medium - `nextWeekWithCapacityFor` can advertise a week that `bookContractor` refuses

**Area:** market quote honesty.

**Evidence:** `#nextWeekWithCapacityFor`
(`src/farmbench/engine/contractor-capacity.ts:238-264`) computes
`availableCrewDays = floor(adjustedRemaining/100 * poolCrewDays)` from the
reputation-adjusted percentage only. `#bookContractor` (385-395) additionally
caps crew-days by `physicalFreePct` (the un-adjusted free share), because
standing must not create headcount. With `contractorScore > 50` the factor
`0.8 + score/250` exceeds 1 (`contractor-capacity.ts:499-514`), so the hint can
name a week whose physical pool cannot absorb the request.

**Why it matters:** the function's own doc says the published
`nextAvailableWeek` must be bookable, not merely a week with a nonzero
percentage.

**Exact fix:** inside `nextWeekWithCapacityFor`, compute both the adjusted and
the physical remaining percentage for the week and use
`min(adjusted, physical)` before flooring to crew-days (or accept a
`physicalRemainingPct` per quote). `nextAvailableWeekForService`
(`hire-contractor.ts:163-188`) has the same expression and needs the same cap.

**Regression scenarios:**
- Positive: with score 100 and a nearly full week, the hint skips that week and
  a retry in the named week succeeds.
- Negative: at score 50 the returned week is identical to today.

---

## F-09-05 - Medium - Contractor rate surfaces disagree, including a 3-8x tiling gap

**Area:** market/quote.

**Evidence:** `get_contractor_rate`
(`src/farmbench/tools/registry/markets.ts:282-343`) returns the raw
`contractorWeekQuote` - no own-booking drawdown, no reputation adjustment.
`contractorMarketView` (`machinery.ts:459-509`) and the observation
(`observe-views.ts`, contractor block) apply `contractorContext`, and
`hire_contractor` charges that adjusted rate. For tiling the market view
publishes `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM) = 95,000`
cents/acre (`machinery.ts:439-450`; `tile-drainage.ts:69-75,143-157`) while hire
charges `contractorRate(12,000, remaining)` = 12,000-30,000 cents/acre
(`hire-contractor.ts:146-161,735-738`).

**Why it matters:** one concept should have one price authority; an agent
planning from `get_contractor_rate` or the market view can be wrong by a large
factor.

**Exact fix:** route `get_contractor_rate` through
`contractorAdjustedRemainingPct(quote, contractorContext(...))` and publish the
same `quotedRateCentsPerAcre` as `get_contractor_market`. For tiling, choose one
authority: either charge `tileInstallationCostCents(acres, DEFAULT_TILE_SYSTEM,
adjustedRemaining)` in the hire path, or stop publishing the catalog install
rate in the contractor view and show the pool-derived rate.

**Regression scenarios:**
- Positive: all three surfaces return one identical rate for a service/week.
- Negative: with neutral reputation and no bookings, the rate equals today's
  raw quote; no settlement amount changes except the deliberately unified
  tiling figure.

---

## F-09-06 - Medium - Next-year bookings are not counted when checking next-year capacity

**Area:** booking / capacity.

**Evidence:** `bookedCrewDaysForWeek` filters
`(item.dueYearIndex ?? clock.yearIndex) === state.clock.yearIndex`
(`hire-contractor.ts:110-116`). When `startDay < clock.day` the booking is
placed in the next year (`hire-contractor.ts:488-494`) but the capacity check
still counts only current-year items (`contractorContext`, 135-144, and
`bookContractor` at 538-549). Two next-year bookings for the same service week
each see zero drawdown, and `get_contractor_market` only lists current-year
weeks (`machinery.ts:464-467`), so the second is invisible too.

**Why it matters:** the year-boundary path can overbook the physical pool,
which is the exact failure the pool model exists to prevent.

**Exact fix:** give `bookedCrewDaysForWeek` a `yearIndex` parameter and pass
`bookingYearIndex` from the booking path; keep the current-year read unchanged
elsewhere. Include the next year's first weeks in the market view when the
clock is near day 365.

**Regression scenarios:**
- Positive: after one next-year booking, a second same-week next-year booking
  sees reduced capacity and eventually `CONTRACTOR_UNAVAILABLE`.
- Negative: current-year quotes and bookings are bit-identical.

---

## F-09-07 - Low - Night forfeiture is forgiven when cash is short

**Area:** cancellation / settlement.

**Evidence:** `settleBookingForfeiture`
(`src/farmbench/engine/coop-system.ts:582-640`) posts the 25% penalty only if
`cashCents >= penaltyCents` (591-606); the Night expiry paths call it for stale
or exhausted bookings (991-1044). The agent cancel tool instead refuses with
`INSUFFICIENT_FUNDS` (`machinery.ts:2015-2024`).

**Why it matters:** two paths for one obligation give different outcomes: a
solvent farm pays 25%, a cashless farm pays nothing but loses standing. The
docstring calls the no-negative-cash rule deliberate, so this is reported as a
bounded asymmetry rather than a crash.

**Exact fix:** in `settleBookingForfeiture`, when unaffordable, book the
remainder through `postUncoveredObligation` (the existing once-per-year payable
path used by lease rent and theft) under a booking-id once key, or defer the
expiry (like the unaffordable path at 1045-1075) instead of dropping the
liability. Keep standing -3 in either case.

**Regression scenarios:**
- Positive: a zero-cash farm's expired booking creates an `accounts_payable`
  obligation of exactly 25% of locked cost, once.
- Negative: a solvent farm's forfeiture is unchanged.

---

## F-09-08 - Low - Immediate contractor harvest can charge and report success without applying the harvest effect

**Area:** completion.

**Evidence:** the harvest effect is nested under `if (crops !== undefined)`
(`hire-contractor.ts:854-983`). When no equipment/crop catalog is available in
context, no completion runs, yet the ledger entry (1088-1100), the completed
order (1104-1137) and the +2 reputation (1138-1153) still happen, with
`effectNote` left as `'recorded'`.

**Why it matters:** a charge without the promised effect is a silent loss; the
response data does say `effect: 'recorded'`, but cash is already gone.

**Exact fix:** if `operation === 'harvest'` and `context?.catalog?.crops` is
undefined, refuse with `ENABLING_TOOL_REQUIRED` (or a validation error) before
posting, or skip the ledger and reputation and return a non-OK code. The same
guard should apply to any future service whose effect depends on catalog data.

**Regression scenarios:**
- Positive: harvest hire without a catalog returns a refusal and leaves cash
  and reputation unchanged.
- Negative: with the catalog present the harvest result is identical.

---

## F-09-09 - Low - Several field operations have no contractor service

**Area:** scope gap.

**Evidence:** `ContractorService` and `CONTRACTOR_SERVICE_IDS`
(`contractor-capacity.ts:20-42`) cover combine_harvest, spraying, hauling,
tiling, baling, trucking, till, plant and drill. Fertilize, lime, irrigate,
weed/mow, mulch, roll, stone-pick, construct and repair-tile have no booking
path, and the immediate `hire_contractor` handler has no branch for them.

**Why it matters:** the alternate path cannot run a full season for an agent
with no machinery, even if F-09-01 is fixed.

**Exact fix (product decision):** either document the contractor path as
covering only the nine services and require owned machinery for the rest, or
add services with `BASE_POOL_CREW_DAYS`/`PEAK_WEEK`/`BASE_RATE_CENTS` entries
and settlement branches reusing the existing work-order handlers. The latter is
preferred if the "contractor-only" premise is meant to be a real path.

**Regression scenarios:**
- Positive (if services are added): a zero-machine farm can fertilize and lime
  through a booked window.
- Negative: existing nine services' quotes and settlements are unchanged.

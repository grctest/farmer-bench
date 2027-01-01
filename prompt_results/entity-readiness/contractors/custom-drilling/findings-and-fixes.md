# Findings and fixes — custom drilling (`drill`)

Re-derived source-first on 2026-12-28 for
`prompts/plan-prompt/contractors-09-custom-drilling.md`.

Evidence class for every finding below: **source-verified**. No fixed-seed
dispatcher probe was authorised or run.

## Ranking

- **Critical** — core-loop blocker, state corruption, harness crash or money mint.
- **High** — advertised capability dead, materially misleading, economically
  exploitable or major compliance gap.
- **Medium** — partial mechanic, hidden state or material agent friction.
- **Low** — localized schema/document/helper drift.

---

## F-01 — High — A booked drill never substitutes for an owned machine/operator

**What is wrong.** The custom-drilling entity is advertised as an alternative
to owning a drill/planter. The booking path (`bookContractor`, persisted
`contractor_booking`) only reserves regional crew-days; the enabling tool
`plant_field` still runs through `createPlantingWorkOrder` →
`maybeActivateCropWorkOrder(..., { requireRunnable: true })` →
`bindRunnableCropWorkOrder`. That helper binds a free **owned** machine from
`state.machinery.machines`; with none it returns `NO_CAPABLE_EQUIPMENT`.
The `bookingId` on the plant order is only consulted later, at Night
settlement (`boundPlantApplication`), never to satisfy the binding.

**Evidence.**

- `src/farmbench/tools/registry/field-work.ts#plant_field` invokes
  `createPlantingWorkOrder`.
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  calls `maybeActivateCropWorkOrder(args, context, proposed, { requireRunnable: true })`
  (around line 1722 / 2244).
- `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` →
  `activateCropWorkOrderCore` → `bindRunnableCropWorkOrder` when no
  machine/operator is supplied.
- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`
  (line 274) iterates `state.machinery.machines` and returns
  `NO_CAPABLE_EQUIPMENT` at line 518 when `machineIds.length === 0`.
- The opening fleet includes `planter_8row`
  (`src/farmbench/catalog/data/equipment.json`, `starting_fleet`), which is why
  the default scenario can execute the enabling path; a planter-less farm
  cannot.

**Exact fix.** In `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`
(and the `activateCropWorkOrderCore` dispatch path), when the order's
`effectData` carries a live `bookingId` naming a `contractor_booking` with
`productId` in `{'drill','plant'}` for the same field and within its written
window, complete the binding with the contractor synthetic resources
(`machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'`) instead of requiring an
owned machine — mirroring how `hire_contractor`'s immediate harvest/spray
branches build synthetic `CONTRACTOR` orders. Do not bypass the seed inventory,
soil-temperature/frost or label gates.

**Regression scenarios.**

- Positive: fixed seed, state with a live in-window `drill` booking on a field
  and **no** plant-capable machine; `plant_field` with `contractorBookingId`
  returns `OK`/`QUEUED`, the order binds as `CONTRACTOR`, and at Night the
  booking settles full cost with +2 standing.
- Negative: same call with **no** booking id, or outside the booking window,
  still returns `NO_CAPABLE_EQUIPMENT` (no free contractor pass), and a booked
  window on the wrong field returns `UNKNOWN_BOOKING`.

---

## F-02 — High — A fulfilled drill can still be cancelled for only 25%

**What is wrong.** After `plant_field` has created a complete `plant_crop`
order carrying `effectData.bookingId` (the stand exists and seed has been
consumed), the scheduled `contractor_booking` remains in `state.scheduled`
until Night. `cancel_contractor_booking` does not check whether the booking
was already enabled; it calls `settleBookingForfeiture`, which charges only the
25% penalty and −3 standing and removes the booking. The agent keeps the
drilled stand and the seed drawdown for 25% of the contract price.

**Evidence.**

- `src/farmbench/tools/registry/machinery.ts` — `cancel_contractor_booking`
  (order 72.5, line ~2118) looks up the booking by id and immediately calls
  `settleBookingForfeiture`; no `plant_crop`/`boundPlantApplication` check.
- `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` (line 808)
  charges `contractorBookingCancellationCents(item.amountCents)` only.
- `src/farmbench/tools/registry-work-order-planting.ts#contractorBookingForPlanting`
  already prevents a second use (`BOOKING_ALREADY_USED`), confirming the
  "used" state is detectable before Night.
- `src/farmbench/engine/observe-views.ts` (line ~8192) already computes
  `enablingApplied` for the observation but the cancel tool ignores it.

**Exact fix.** In `src/farmbench/tools/registry/machinery.ts` inside
`cancel_contractor_booking`, before forfeiture: detect a completed
`plant_crop` order (same field + `bookingId`) via the same helper shape as
`boundPlantApplication`; return a specific code (e.g.
`BOOKING_ALREADY_ENABLED`) with the remaining locked cost and a notice naming
`settle`/the pending Night charge instead of forfeiting. Optionally settle the
full locked cost immediately with `CONTRACTOR_BOOKING_SETTLE_STANDING`.

**Regression scenarios.**

- Positive: `plant_field` completes with the booking, then
  `cancel_contractor_booking` returns `BOOKING_ALREADY_ENABLED`, cash is
  unchanged at the call, and the next Night posts the full locked cost once
  with +2 standing and removes the booking.
- Negative: `cancel_contractor_booking` before any `plant_field` still returns
  `OK`, posts 25% once and −3 standing.

---

## F-03 — High — Published quote rates use adjusted capacity; booking locks raw price

**What is wrong.** `bookContractor` locks the rate from the **unadjusted**
seeded `quote.remainingCapacityPct` (comment: "Standing changes queue
priority, never price"). However the public read surfaces compute
`quotedRateCents` from `contractorAdjustedRemainingPct(...)`, which includes
the farm's reputation factor and its own booked crew-days (and, in
`get_machinery_status`/`get_contractor_market`, the NPC arena share). For any
reputation ≠ 50 or after the farm's own bookings the published quote differs
from the locked rate; an agent that offers the published quote can be rejected
as below the hidden quote.

**Evidence.**

- `src/farmbench/engine/contractor-capacity.ts#bookContractor` (lines 426–432)
  locks `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)`.
- `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (line ~468)
  publishes `publishedRatePerAcreCents(service, quote.baseRateCents, adjusted)`.
- `src/farmbench/tools/registry/markets.ts#get_contractor_rate` (line ~427)
  publishes the adjusted rate (CCH-M3 comment).
- `src/farmbench/engine/observe-views.ts` (lines ~8230+) publishes the adjusted
  rate in every quote strip.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` (line ~673)
  rejects `offeredRate < quotedRatePerAcre` where `quotedRatePerAcre` is the
  locked (`future.booking.rateCents`) value.

**Exact fix.** Choose one authority. To honour the documented "capacity only"
reputation rule, make every read surface quote
`contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)`
(the same input `bookContractor` charges), keeping
`contractorAdjustedRemainingPct` in `remainingCapacityPct`/`availableCrewDays`
only. Alternatively (if the adjusted rate is the intended price), change
`bookContractor` to lock `contractorAdjustedRemainingPct` and remove the
"standing never prices" comment. Either change must be applied to all five
sites together.

**Regression scenarios.**

- Positive: set contractor reputation to 100, read `get_machinery_status` /
  `get_contractor_market` / `get_contractor_rate` / `buildObservation` for
  `drill`, then book with `rateCentsPerAcre` equal to the published quote; the
  booking returns `OK` and `lockedCostCents = quote * acres`.
- Negative: a quote surface must not change `quotedRateCents` merely because
  reputation moved while `remainingCapacityPct` is unchanged (or, if the other
  authority is chosen, the locked cost must equal the published quote in the
  same call).

---

## F-04 — Medium — Observation/shared-market capacity strips omit NPC share and hire markers

**What is wrong.** Three read surfaces compute adjusted capacity differently:

- `contractorMarketView` (`get_machinery_status`, `get_contractor_market`)
  uses `contractorContext` (scheduled + `hire_contractor_crew` +
  `custom_job_crew` markers + reputation + NPC share).
- `buildObservation` (`observe-views.ts` `contractor` block / `drillWeeks`)
  uses only `bookedCrewDays` (from `contractorBookings`) + `contractorScore`;
  it omits `npcBookedSharePct` and immediate-hire markers.
- `get_shared_market` publishes **two** blocks in one response:
  `contractorCapacity[]` (line ~1017) omits `npcBookedSharePct` and matches
  bookings by `floor((dueDay-1)/7)`, while `contractor.weeks[]` (line ~995)
  includes `npcBookedSharePct` and matches `item.weekIndex`. The same response
  therefore reports two different remaining capacities for the same drill week.
- `contractor-capacity.ts#bookContractor` (line 408) builds its per-week
  context without `npcBookedSharePct`, so a caller that does not pre-check
  every week (the immediate-hire path) gates on an NPC-unadjusted pool. The
  drill window path happens to pre-check with `contractorContext`, so drill
  itself is currently protected.

**Evidence.**

- `src/farmbench/engine/observe-views.ts` lines ~8091–8420 (`contractorBookings`,
  `drillWeeks`, `quoteWeeksFor`).
- `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` lines ~965–1068.
- `src/farmbench/tools/registry/machinery.ts#contractorMarketView` lines ~446–520
  (the authoritative shared context).
- `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext`.

**Exact fix.** Derive every readout from one context: import/reuse
`contractorContext(state, service, weekIndex, yearIndex)` in `observe-views.ts`
and in both blocks of `sharedMarketReport`. In `sharedMarketReport`, use
`bookedCrewDaysForWeek` (which also carries the markers) and the persisted
`item.weekIndex`. In `bookContractor`'s `contextForWeek`, propagate
`options.npcBookedSharePct` (add the field to the options type) so all callers
gate on the same pool.

**Regression scenarios.**

- Positive: state with a populated NPC arena and one immediate hire marker in
  the drill week; `remainingCapacityPct` and `availableCrewDays` for drill are
  identical across `get_contractor_market`, `get_machinery_status`,
  `get_shared_market` (both blocks) and `buildObservation`.
- Negative: with no arena, no markers and reputation 50, all four surfaces
  still agree with `contractorWeekQuote` and with each other.

---

## F-05 — Medium — Capacity scan cannot satisfy capacity **and** the soil-temperature gate

**What is wrong.** `nextWeekWithCapacity` and `nextWeekWithCapacityFor` scan
only capacity. The observation's `nextAvailableWeek` for drill also scans
capacity only. The prompt requires the scan to find a slot satisfying both
capacity and the soil-temperature/planting-window gate — it cannot; the agent
must independently read each field's `soil.temperatureC` and the crop's
planting window and cross-reference. A week with capacity can still be
agronomically unusable (cold soil), and a week with good soil can be exhausted.

**Evidence.**

- `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` (line 257)
  and `#nextWeekWithCapacityFor` (line 274) consider `remainingCapacityPct` /
  `availableCrewDays` only.
- `src/farmbench/engine/observe-views.ts` `drillNext = nextWeekWithCapacityFor(drillWeeks, 0, 1, { contractorScore })`.
- `src/farmbench/tools/registry-work-order-planting.ts#plantingSeedbedAssessment`
  (line 215) is the soil-temperature authority; it is only evaluated inside
  `createPlantingWorkOrder` (line ~1490), not by any scan.

**Exact fix.** Add an optional predicate parameter to
`nextWeekWithCapacityFor` (e.g. `accept?: (weekIndex) => boolean`) or add a
`plantingWindow`/`soilTempEligible` boolean to each published drill week from
the field's projected soil temperature; have `buildObservation` and the hire
hint pass a predicate that requires both capacity ≥ crewDays and a
crop/field-established soil-temperature forecast. Keep the existing
capacity-only callers unchanged.

**Regression scenarios.**

- Positive: a seeded state whose week 6 is full, week 7 has capacity but cold
  soil, and week 8 has capacity and warm soil; the scan returns week 8, and
  booking that week succeeds and `plant_field` passes the seedbed gate.
- Negative: if all capacity-positive weeks are cold, the scan returns `null`
  rather than sending the agent to an unusable slot.

---

## F-06 — Medium — Observation does not publish seed availability for the booked crop

**What is wrong.** `buildObservation` exposes soil temperature and
`allowExternalLabor` and the drill quote surface, but no seed availability for
the booked crop. The agent learns that `plant_field` needs seed only when it
fails with `INSUFFICIENT_INVENTORY` (`enablingTool: 'order_input'`). The
prompt asks that observation disclose seed availability alongside the quote.

**Evidence.**

- `src/farmbench/engine/observe.ts` returns `allowExternalLabor`
  (line ~6038), field `soilTemperatureC`, and `contractor` (line ~6490), but
  does not expose inventory quantities (storage lots carry lot id + moisture
  only, line ~443).
- `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`
  (line 1420) is the authority that raises `INSUFFICIENT_INVENTORY` only at
  `plant_field` time.
- `get_inventory` is a separate tool (`src/farmbench/tools/registry/observe.ts`,
  line 478).

**Exact fix.** In `buildObservation`'s `contractor` block (or a `seedReadiness`
sub-block), publish, for each live `drill`/`plant` booking: its `cropId`, the
required seed units for the field (from the persisted booking spec or catalog
seeding rate), the seed product id and on-hand quantity, and an
`enablingTool` (`order_input` when short). Read it from the same
`seedInventoryForPlantOrder` authority.

**Regression scenarios.**

- Positive: a booking with `cropId: 'corn'` and zero seed shows
  `seedAvailable: false`, required vs on-hand units and
  `enablingTool: 'order_input'`; after buying seed, the same block shows the
  matching on-hand quantity.
- Negative: with no drill/plant bookings the block is absent or empty and
  never invents requirements.

---

## F-07 — Low — Booking horizon is eight weeks, not the documented nine

**What is wrong.** The prompt describes a 9-week-ahead booking scan. The code
allows `currentWeek..currentWeek+7` (eight weeks) and every scan array is
length 8 (`bookContractor` candidateQuotes, `get_contractor_market`,
`get_machinery_status`, `get_shared_market`, observation strips).

**Evidence.**

- `src/farmbench/tools/registry/machinery/hire-contractor.ts` line ~547
  (`absoluteWeek > currentAbsoluteWeek + 7`) and
  `horizonEndWeek: currentWeek + 8`.
- `src/farmbench/engine/contractor-capacity.ts#bookContractor` line ~450
  (`Array.from({ length: 8 }, ...)`).
- `src/farmbench/tools/registry/machinery.ts#get_contractor_market`
  (`weekCount = 8`).
- `lat.md/machinery-labor.md` does not claim nine; the 8-week proposition is
  consistent with the code and `get_contractor_market` description.

**Exact fix.** Either correct the prompt/spec to "eight weeks" or extend the
horizon to current..+8 (nine) in `hire-contractor.ts` (`+ 7` → `+ 8`,
`horizonEndWeek` → `currentWeek + 9`), `bookContractor` candidateQuotes (9),
and every read surface's array length (9).

**Regression scenarios.**

- Positive: booking at `currentWeek + 7` succeeds; at `currentWeek + 8`
  returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek = currentWeek + 8`.
- Negative: if extended to nine, booking at `currentWeek + 8` succeeds and
  `currentWeek + 9` is refused with the matching horizon.

---

## F-08 — Low — Multi-week window pre-check and `bookContractor` disagree

**What is wrong.** The hire handler validates a multi-week window by checking
each week for its per-week share of crew-days (`perWeekCrewDays`), but then
calls `bookContractor` with the **total** `crewDays` against the start week.
A window that the per-week loop accepts can still be refused because the start
week cannot absorb all crew-days by itself.

**Evidence.**

- `src/farmbench/tools/registry/machinery/hire-contractor.ts` lines ~600–645
  (per-week loop) then lines ~630–650 (`bookContractor({ ..., crewDays, ... })`).
- `src/farmbench/engine/contractor-capacity.ts#bookContractor` checks
  `crewDays <= availableCrewDays` for `weekIndex` (line ~426).

**Exact fix.** Call `bookContractor` with the per-week share for the start
week (or add a `windowEndWeek`/`perWeekCrewDays` mode), and keep the full
crew-days as the persisted `quantity` for `bookedCrewDaysForWeek`. Alternatively
skip `bookContractor`'s whole-request check when the handler already validated
every week.

**Regression scenarios.**

- Positive: start week has 5 free drill crew-days and next week 5 free; a
  10-crew-day window spanning both weeks books successfully.
- Negative: start week has 4 free and next week 10; the same 10-crew-day
  window is refused with `CONTRACTOR_UNAVAILABLE` (no overbooking).

---

## F-09 — Low — Next-year drill bookings are quoted against the wrong week/year

**What is wrong.** `buildObservation`'s per-booking quote calls
`contractorWeekQuote(seed, service, weekIndex)` without `yearIndex`, ignoring
`dueYearIndex`. `get_shared_market`'s `contractorCapacity` array filters by
`floor((dueDay - 1) / 7)` without `dueYearIndex`. A booking placed late in the
year for early next year is therefore quoted/attributed using the current
year's seeded pool and rate. `bookedCrewDaysForWeek` itself handles years
correctly.

**Evidence.**

- `src/farmbench/engine/observe-views.ts` lines ~8121–8136.
- `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` lines
  ~1012–1040.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek`
  (correct year filter).

**Exact fix.** Pass `item.dueYearIndex ?? clock.yearIndex` to
`contractorWeekQuote` in `observe-views.ts`, and filter by
`(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` (and
`item.weekIndex`) in the `contractorCapacity` block of `sharedMarketReport`.

**Regression scenarios.**

- Positive: book drill on day 360 for next-year day 5; the observation and
  `get_shared_market` show the next-year week capacity/rate matching
  `get_contractor_market` at that horizon, and `bookedCrewDaysForWeek` counts
  only the correct year.
- Negative: the same week in the current year is unaffected.

---

## F-10 — Low — `cancel_contractor_booking` schema omits the `id` alias its handler accepts

**What is wrong.** The handler reads `bookingId`, `booking_id` and `id`
(`stringArgAny`), and `validateToolArgs` accepts `id`, but the generated
provider schema's closed property list for `cancel_contractor_booking` does not
contain `id` (`additionalProperties: false`). A schema-conformant provider
caller cannot use the alias.

**Evidence.**

- `src/farmbench/tools/registry/machinery.ts` line ~2124 (`stringArgAny(input,
  'bookingId', 'booking_id', 'id')`).
- `src/farmbench/tools/input-schema-fallbacks.json` list for
  `cancel_contractor_booking` lacks `id`.
- `tests/unit/entity-readiness/contractors-custom-drilling.test.ts` asserts
  `validateToolArgs` accepts `{ id: 'X' }` and only compiles `{ booking_id }`
  against the export schema.

**Exact fix.** Either add `id` to the generated fallback keys for
`cancel_contractor_booking` (or `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS`) or drop
the `id` alias from the handler/validator path so there is one surface.

**Regression scenarios.**

- Positive: `sharedAjv.compile(exportToolSchemas()['cancel_contractor_booking']
  .inputSchema)({ id: 'X' })` is true and the call cancels the booking.
- Negative: an unknown key such as `foo` still fails the closed schema.

---

## F-11 — Low — `CONTRACTOR_SERVICES` anchor is module-local and carries ids only

**What is wrong.** The prompt cites
`src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` as carrying the
display name. In source it is a non-exported `const` holding only service ids;
display names come from `CONTRACTOR_SERVICE_LABELS` in
`contractor-capacity.ts`.

**Evidence.**

- `src/farmbench/tools/registry/machinery.ts` `const CONTRACTOR_SERVICES`
  (line ~411, not exported).
- `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS`
  (line 44, `drill: 'Custom drilling'`).

**Exact fix.** Export `CONTRACTOR_SERVICES` from machinery.ts (or point the
documentation at `CONTRACTOR_SERVICE_IDS`/`CONTRACTOR_SERVICE_LABELS`).

**Regression scenarios.**

- Positive: a test imports `CONTRACTOR_SERVICES` and asserts it contains
  `'drill'` exactly once and `CONTRACTOR_SERVICE_LABELS.drill === 'Custom drilling'`.
- Negative: no duplicate service id is added.

---

## F-12 — Low — Written seed terms are only partially enforced at enablement

**What is wrong.** `contractorBookingForPlanting` compares the booking spec's
`cropId`, `seedLotId` and `seedUnits` (when supplied), but it ignores
`spec.seedUnit` (written at hire time) and skips the `seedUnits` comparison
entirely if the enabling call omits `seedUnits` (the handler then computes a
default). So a booking written with explicit seed terms can be fulfilled with
different seed units/unit.

**Evidence.**

- `src/farmbench/tools/registry/machinery/hire-contractor.ts` lines ~700–745
  persist `cropId`, `seedUnits`, `seedUnit`, `seedLotId` in `contractorSpec`.
- `src/farmbench/tools/registry-work-order-planting.ts#contractorBookingForPlanting`
  lines ~322–342 compare only `cropId`, `seedLotId`, and a present numeric
  `seedUnits`.

**Exact fix.** Add a `seedUnit` comparison and treat a missing `seedUnits` on
the enabling call as a mismatch (or resolve the default first, then compare).

**Regression scenarios.**

- Positive: a booking written with `seedUnits: 335000, seedUnit: 'seeds'`
  rejects a `plant_field` call with `seedUnits: 100` or
  `seedUnit: 'seeds/ac'` as `BOOKING_TERM_MISMATCH`.
- Negative: a booking with no written seed terms accepts the enabling call's
  values.

---

## F-13 — Low — The `drill` service has no agronomic distinction from `plant`

**What is wrong.** `drill` and `plant` share `operation: 'plant'`, the same
`plant_field` enabling tool and the same row planter / seeding-rate / depth
logic. The only differences are the service id, the `2800` vs `3200` base rate,
and the `20` vs `30` base pool. There is no drill machine in the catalog and no
"drilled stand" concept distinct from a row-planted stand.

**Evidence.**

- `src/farmbench/tools/registry/machinery/hire-contractor.ts` `opMap`
  (`drill: 'plant'`, `plant: 'plant'`).
- `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS.drill = 2800`,
  `#BASE_POOL_CREW_DAYS.drill = 20`.
- `src/farmbench/tools/registry-work-order-planting.ts` has no drill-specific
  branch; `crop-operations`/`crops` docs do not define a drill operation.

**Exact fix.** If the benchmark intends drill-specific agronomy, add a
`drill` operation / seeding-rate-depth variation in `createPlantingWorkOrder`
gated on the booking's service. If not, document that custom drilling is
priced custom planting and keep the label/rate distinction only.

**Regression scenarios.**

- Positive (if implemented): a `drill` booking produces the documented
  drill seeding rate/depth, while a `plant` booking keeps the row-planter rate.
- Negative: without a drill booking, the standard `plant_field` path is
  unchanged.

---

## F-14 — Low — `cancel_contractor_booking` is external-labour gated

**What is wrong.** `cancel_contractor_booking` is in
`EXTERNAL_LABOR_GATED_TOOLS` alongside `hire_contractor`. If a run config has
`allowExternalLabor` turned off after a booking already exists, the agent
cannot cancel it; it must let the booking lapse/forfeit (25%, −3 standing).
The gate makes sense for hiring, but cancellation is the recovery path.

**Evidence.**

- `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` (line 96).
- `src/farmbench/runner/dispatcher.ts` lines ~1235–1246 (returns
  `EXTERNAL_LABOR_DISABLED`).
- `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` lapse path.

**Exact fix.** Remove `cancel_contractor_booking` from
`EXTERNAL_LABOR_GATED_TOOLS` so a live booking can always be returned to the
market for its 25% penalty; keep `hire_contractor` gated.

**Regression scenarios.**

- Positive: with `allowExternalLabor: false` and a live booking,
  `cancel_contractor_booking` returns `OK`, posts 25% and −3 standing.
- Negative: `hire_contractor` remains hidden/refused under the same flag.

---

## Re-verification of the prompt's current implementation notes

| Note | Status in current source |
|---|---|
| `REPUTATION_TRUSTED_MIN_SCORE` in `reputation.ts` | Present (`= 85`) |
| `carryoverPlantBackDays` in `application-constraints.ts` | Present, consumed by `plant_field` |
| Service labels resolved against `PEAK_WEEK`/service catalog | Confirmed |
| `externalLaborAllowed` gate on `hire_contractor` | Confirmed (`availableToolsForState` + dispatcher) |
| Night +2 / −3 settlement | Confirmed (`settleDueContractorBookings` / `settleBookingForfeiture`) |
| Drill booking substitutes for owned drill/operator | **Still open** — F-01 |
| Completed drill cancellable for 25% | **Still open** — F-02 |
| Booking horizon 8 weeks (not 9) | **Confirmed** — F-07 |
| No runtime probe | Confirmed — no probe run |


---

## Implementation status

Verified in the current working tree on 2027-01-01. All fourteen findings are
**Implemented and verified**: each is enforced by the current source and each
has a regression test that was executed. The table names the enforcing symbol
and the test that proves it.

Commands used (all passed):

- `bun test tests/unit/entity-readiness/contractors-custom-drilling.test.ts` —
  24 pass / 0 fail
- `bun test tests/contractor-quote.test.ts` — 18 pass / 0 fail (nine-week
  horizon, per-week window gate, one price authority)
- `bunx biome check src/farmbench/tools/input-schema-fallbacks.ts
  tests/unit/entity-readiness/contractors-custom-drilling.test.ts` — clean
- `bunx lat check` — no error under `lat.md/machinery-labor.md` (the tree
  carries 297 pre-existing errors elsewhere; none are in the edited file)

| Id | Severity | Status | Files / symbols | Test evidence | Behaviour change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (contractor `plant`/`drill` branch binds `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'` for a live in-window booking); `src/farmbench/tools/registry-work-order-planting.ts#contractorBookingForPlanting` | `F-01 a booked drill completes with no owned plant-capable machine`; `CD-01/CD-07 a bound, completed plant fulfils the booked drill exactly once`; `CD-07 a booking is bound only to its own field and window` | A booked window can now be enabled on a planter-less farm; an unbooked, out-of-window or cross-field call still refuses (`NO_CAPABLE_EQUIPMENT` / `UNKNOWN_BOOKING` / `BOOKING_WINDOW_CLOSED`) |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking` (detects a completed `plant_crop`/`spray_field` order carrying the booking id and returns `BOOKING_ALREADY_ENABLED`) | `F-02 a fulfilled drill cannot be cancelled for the 25% penalty`; `CD-02 honouring adds two standing; cancelling subtracts three` | A fulfilled booking no longer forfeits 25% while the stand remains; it settles full cost at Night |
| F-03 | High | Implemented and verified | `src/farmbench/engine/contractor-capacity.ts#contractorPriceRateCents` / `#contractorPriceRemainingPct` (one price authority: seeded drawdown + own bookings + standing fee multiplier, no arena overlay); used by `contractorMarketView`, `get_contractor_rate`, `buildObservation` and `bookContractor` | `F-03 a published drill quote is the rate the booking locks`; `CD-04 read publishers agree on adjusted remaining capacity`; `CD-09 caller-supplied rate inputs cannot create a below-market quote` | Published quote and locked charge are now the same number; the standing fee multiplier applies to the rate on both sides |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` contractor block and `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` both derive from `contractorContext` (NPC share + crew-day markers + standing); `contractorCapacity` uses `contractorWeekIndex` | `F-04 shared-market blocks agree on drill capacity`; `CD-04 …` | `get_shared_market`'s two blocks, `get_machinery_status`, `get_contractor_market` and the observation now publish the same capacity for the same drill week |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity(For)` accept predicate; `src/farmbench/engine/planting-soil-forecast.ts#plantingSoilTempPredicate`; observation quote rows publish `minSoilTempC`, `projectedSoilTempC`, `soilTempEligible` | `F-05 drill quote strip publishes the soil-temperature gate` | `nextAvailableWeek` for drill is capacity **and** seedbed eligible |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` booking `seedReadiness` block; `src/farmbench/engine/input-market.ts#seedAvailabilityForCrop` | `F-06 observation publishes seed readiness for the booked drill` | A booked `plant`/`drill` row now tells the agent whether seed is on hand and names `order_input` when short |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_QUOTE_WEEKS` (`9`); `hire-contractor.ts` horizon uses `CONTRACTOR_QUOTE_WEEKS - 1` and reports `horizonEndWeek: currentWeek + CONTRACTOR_QUOTE_WEEKS` | `tests/contractor-quote.test.ts` ("market and machinery status publish exactly nine weeks", "the booking horizon scans nine weeks ahead"); `CD-03 … nine drill weeks` | Booking horizon is now nine weeks (current..+8) and every read surface publishes nine rows |
| F-08 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts` (`perWeekCrewDays`/`startWeekCrewDays`); `bookContractor` is called with the start week's own share | `F-08 a multi-week window is gated per week`; `tests/contractor-quote.test.ts` ("a multi-week window is checked per week, not against its total in week 0") | A window the per-week loop proves fits now books; a window whose later week is exhausted is still refused |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` passes `item.dueYearIndex ?? clock.yearIndex` to `contractorWeekQuote`; `foundation.ts#sharedMarketReport` uses `contractorContext(state, service, contractorWeekIndex, state.clock.yearIndex)` | `F-09 a next-year drill booking is quoted against the next crop year` | A late-season booking for next year is quoted and counted in the year it belongs to |
| F-10 | Low | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` `TOOL_ARG_KEYS_BY_NAME.cancel_contractor_booking` now carries `bookingId` + `id` | `CD-06 cancel aliases validate and charge the penalty exactly once` | The provider schema advertises the `id` alias the handler already reads |
| F-11 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` (exported, re-exported from `CONTRACTOR_SERVICE_IDS`); `CONTRACTOR_SERVICE_LABELS.drill = 'Custom drilling'` | `F-11 CONTRACTOR_SERVICES is exported and carries drill once` | The anchor now resolves and is exported |
| F-12 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts#contractorBookingForPlanting` (compares `cropId`, `seedLotId`, `seedUnit` and `seedUnits`, treating a missing `seedUnits` on the enabling call as a mismatch) | `F-12 written seed terms reject a mismatched enabling call`; `CD-13 written terms persist on the booking` | A booking written with seed terms can no longer be fulfilled with different seed terms |
| F-13 | Low | Implemented and verified (documented) | `lat.md/machinery-labor.md` contractor-capacity section | `bunx lat check` (no errors in the edited file) | The audit's second branch was chosen: custom drilling is documented as custom planting under a second service id (same `plant_field` agronomy, different label, `2800` vs `3200` base and `20` vs `30` crew-day pool). No agronomic behaviour changed |
| F-14 | Low | Implemented and verified | `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` no longer contains `cancel_contractor_booking`; `availableToolsForState` still hides `hire_contractor` | `F-14 cancelling a live booking is not external-labour gated` | A live booking can always be returned to the market at the 25% penalty, even when external labour is disabled |

### Stale-artifact note (not regenerated)

`docs/reference/tools/machinery-4.json` still records the pre-F-10
`cancel_contractor_booking` input schema (no `id` property). It was deliberately
not regenerated (`bun run docs:tools` / `bun run api:manifest` were out of
scope). `tests/unit/tools/reference-drift.test.ts` compares the tool count and
tool list, not per-property schema bodies, so no test fails; the file should be
regenerated on the next full reference refresh.

### Test-fixture corrections made in this pass

`tests/unit/entity-readiness/contractors-custom-drilling.test.ts` was written
against an older contract and had to be refreshed:

- a drill hire now settles the field's **whole** authoritative acreage
  (`hire-contractor.ts`), so the fixture books 40 acres (= 4 crew-days) instead
  of `acres: 10`;
- the shared NPC arena's 55% drawdown leaves the seeded week-6 drill pool with
  only 3 crew-days, so the fixture runs the regional-only pool;
- the booking window is week 6 only (`startDay: 43`, `endDay: 49`) because the
  seeded week-7 pool is exhausted;
- the horizon assertions now use `CONTRACTOR_QUOTE_WEEKS` (9) instead of a
  literal 8;
- the "unrelated plant order" fixture used a non-existent field id (`F-999`)
  that failed `assertStateInvariants`; it now uses the real field;
- the post-settlement assertion was inverted: a fulfilled drill **does** leave
  a `cropStand` (that is the point of the booking), so it now asserts the stand
  exists with `plantingDay` 45 and is not re-applied at Night.

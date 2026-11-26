# Findings and fixes — `drill` custom hire

All findings are `source-verified` from the current `src/` tree. IDs are new to
this audit; no prior audit status was inherited. Ranking follows prompt §6:
Critical = core-loop blocker / state corruption / harness crash / money mint;
High = advertised capability dead or economically exploitable; Medium = partial
mechanic, hidden state or material agent friction; Low = localized schema or
document drift.

## CD-01 — Critical — Night settlement mints a drilled stand from an unrelated or proposed plant order

**Evidence (source-verified).** `labor-system.ts:553-580`
`contractorBookingEffectInput` takes the **first** `plant_crop` work order in
`state.workOrders` regardless of field or status and passes its `cropId`,
`seedUnits`, `seedUnit` into `settleDueContractorBookings`
(`labor-system.ts:606-611`). `coop-system.ts:364-388`
`contractorBookingFieldEffect` then builds a *complete* `plant_crop` order for
`item.supplierId` (the booked field) with `populationFactor: 1` and calls
`applyCropWorkOrderCompletion` directly. That bypasses
`requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder`
(`registry-work-order-planting.ts:1046-1058`), the soil-temperature gate
(`:913-944`) and the frost gate (`:962-1003`). Worse, `applyPlantCompletion`
(`crop-completion.ts:467-478`) throws `TypeError ... inconsistent seed data`
when `populationFactor: 1` disagrees with the copied `seedUnits`; the Night
caller `runTick` has no per-system try/catch (`tick.ts:99-104`), so a bad
booking aborts the tick. A stand can therefore be created with zero seed
drawdown for the booked field, or the harness can crash.

**Exact fix.** In `coop-system.ts#contractorBookingFieldEffect` (lines 321-399):
stop synthesizing a `plant_crop` completion from state-wide work-order search.
Persist a typed `contractorSpec` on the `contractor_booking` scheduled item in
`registry/machinery.ts#hire_contractor` (lines 1149-1159) with `service`,
`fieldId`, `weekIndex`, `crewDays`, `cropId`, `seedUnits`, `seedUnit`,
`seedLotId`, `boundaryId`, `grade`, `endDay`, `ratePerAcre`. At Night, require a
bound, completed `plant_field` order for that exact `fieldId` inside
`dueDay..endDay`; run it through the same seed-inventory and soil/frost gates;
call `adjustReputation(+2)` (see CD-02); otherwise leave the booking recoverable
and emit `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT`. Delete the state-wide `.find`
in `labor-system.ts#contractorBookingEffectInput`.

**Positive regression.** Book `drill` for F-002 week 6, buy seed, clear soil
temperature and frost gates, execute `plant_field` for F-002 in the window,
then settle at Night: F-002 gains exactly one stand, seed inventory falls once,
cash is debited exactly once, notice `CONTRACTOR_BOOKING_SETTLED` appears.

**Negative regression.** Book `drill` for F-002 but leave only a *proposed*
plant order for F-001 with cold soil: Night settlement establishes no stand on
F-002, mints no seed, posts no contractor charge for unperformed work, emits a
specific awaiting-enablement notice, and `assertStateInvariants` passes. A
deliberately inconsistent `seedUnits` must produce a handler-level rejection,
never an uncaught `TypeError` in `runTick`.

## CD-02 — High — Honouring a drill booking never awards the advertised +2 standing

**Evidence (source-verified).** `registry/machinery.ts:1391-1406` applies
`adjustReputation(COUNTERPARTY.contractor, 2, 'contractor job honoured')` only
in the **immediate-use** branch. That branch is unreachable for `drill`
because `:971-993` returns `ENABLING_TOOL_REQUIRED` for `drill` without
`startDay`/`bookOnly`. `coop-system.ts#settleDueContractorBookings` (401-515)
posts cash, ledger and a notice but never calls `adjustReputation`.
`cancel_contractor_booking` does apply −3 (`machinery.ts:1476-1492`). A drill
customer can therefore only lose standing.

**Exact fix.** Add `adjustReputation(next, COUNTERPARTY.contractor, 2,
'contractor booking honoured', clock)` to the success branch of
`coop-system.ts#settleDueContractorBookings` immediately before the return at
`coop-system.ts:513`, and keep the immediate-path +2 only for the services
that can still reach it (`combine_harvest`, `till`, etc.).

**Positive regression.** Book and honour a drill booking with standing 50:
next `get_contractor_market` reports `contractorScore` 52 and the capacity
factor moves from 1.000 to 1.008 on the next booking.

**Negative regression.** Cancel the same booking: standing 50 → 47, next
capacity factor 0.988, no +2 for a booking that performed no work.

## CD-03 — Medium — `get_shared_market` does not expose drill capacity or `contractorSource`

**Evidence (source-verified).** The prompt's discovery path expects
`get_shared_market` to expose capacity with `contractorSource`
(`npc_arena` | `seeded_regional_market`). `foundation.ts#sharedMarketReport`
(612-620) returns only competitor summary including `npcContractorCapacityPct`;
it has no `contractorSource` and no per-service weeks. The source field is
published by `registry/advanced-systems.ts#competitorsTool` (1780-1816) at
`:1808-1811`, and 8 weeks of (unadjusted) quotes by
`registry/machinery.ts#get_contractor_market` (842-884). Lat documentation
describes `get_shared_market` as covering the "contractor arena"
(`tool-catalog.md` does not detail it; `foundation.ts:152` description says so).

**Exact fix.** Extend `foundation.ts#sharedMarketReport` (612-620) to include
`contractorSource` (same predicate as `advanced-systems.ts:1808-1811`) and a
`contractor` block with the 8-week `drill` quote series from
`contractorWeekQuote`; or, if the split is intentional, change the
`get_shared_market` description at `foundation.ts:152` and the audit prompt
expectation to name `get_competitors` + `get_contractor_market` explicitly.

**Positive regression.** With an NPC arena present, `get_shared_market` returns
`contractorSource: 'npc_arena'` and 8 drill weeks; the agent picks week 6.

**Negative regression.** With no arena, it returns `seeded_regional_market`
and the same 8-week drill surface, never `undefined` or a stale arena value.

## CD-04 — Medium — Three publishers disagree on drill availability

**Evidence (source-verified).** `get_machinery_status`
(`machinery.ts:206-233`) publishes reputation- and own-booking-adjusted
remaining capacity via `contractorAdjustedRemainingPct`. `get_contractor_market`
(`machinery.ts:857-863`) publishes raw `contractorWeekQuote` with neither
adjustment. `bookContractor`'s failure `nextAvailableWeek`
(`contractor-capacity.ts:301-317`) also uses raw quotes, ignoring the
`bookedCrewDays`/`contractorScore` it was passed. The agent can be told a week
has room by the read tools, then be rejected — or be pointed at an unavailable
week after a rejection.

**Exact fix.** In `get_contractor_market`, replace
`contractorWeekQuote(seed, service, firstWeek + offset)` with a quote adjusted
by `contractorContext(state, service, firstWeek + offset)`. In
`bookContractor`, pass `options.bookedCrewDays` / `options.contractorScore`
through `contractorAdjustedRemainingPct` for every candidate week in the
9-week failure scan (lines 303-310).

**Positive regression.** Standing 0 and one existing booking: all three
publishers report the same remaining % and the same next available week.

**Negative regression.** Peak week fully booked: `nextAvailableWeek` points to
a week that actually accepts `crewDays` under the same standing, and all
publishers agree it is >0% remaining.

## CD-05 — Medium — Fractional acres accepted; non-integer locked cost

**Evidence (source-verified).** `machinery.ts:1003` validates `acres` only as
`typeof acres === 'number'`, `> 0`, `<= field.acres`; no
`Number.isSafeInteger` check. `lockedCostCents = ratePerAcre * acres` at
`:1130` can be fractional and is persisted as `amountCents` at `:1154`.
`crewDays = max(1, ceil(acres/10))` at `:1092` is integral, so the crew-day
charge and the money disagree. Prompt §3 stage 4 requires integer acres.

**Exact fix.** Add `!Number.isSafeInteger(acres)` to the rejection at
`registry/machinery.ts:1003` (and to the legacy check at `:905`), before
`crewDays` and `lockedCostCents` are computed.

**Positive regression.** `acres: 10` → `crewDays: 1`, integer `lockedCostCents`,
booking accepted.

**Negative regression.** `acres: 10.5` → `VALIDATION_ERROR`, no scheduled item,
no cash or ledger change, capacity unchanged.

## CD-06 — Low — `cancel_contractor_booking` schema omits handler aliases

**Evidence (source-verified).** Handler reads
`stringArgAny(input, 'bookingId', 'booking_id', 'id')` at
`machinery.ts:1439`, but `input-schema-fallbacks.json` lists only `bookingId`
for this tool; the closed generated schema has `additionalProperties: false`
(`registry.ts:611-614`). `booking_id` and `id` therefore fail
`validateToolArgs` (`runner/tool-validation.ts:39-71`) before the handler.

**Exact fix.** Add `booking_id` and `id` to the generated key list for
`cancel_contractor_booking` in `tools/input-schema-fallbacks.json`, or narrow
the handler at `machinery.ts:1439` to canonical `bookingId` after
`normalizeToolArgKeys` and document the single accepted key.

**Positive regression.** `bookingId: 'CONTRACTOR-drill-42-1'` cancels, charges
25%, returns `OK`.

**Negative regression.** `booking_id` alias either validates and cancels once,
or returns an explicit `VALIDATION_ERROR` — never a silent no-op or double
penalty.

## CD-07 — High — `plant_field` never consumes or validates the persisted booking

**Evidence (source-verified).** `createPlantingWorkOrder`
(`registry-work-order-planting.ts:385-1123`) contains no reference to
`contractor_booking`, `bookingId`, `startDay` or `crewDays`. Its `contractId`
(`:812-814`) is a marketing contract resolved by `programmeIdForContract`, not
a contractor booking. Observation persists bookings independently
(`observe-views.ts:2372-2384`). The hire therefore does not gate, bind or get
consumed by the enabling action; a paid booking can sit in `state.scheduled`
while a completely unrelated planting succeeds.

**Exact fix.** Add optional `contractorBookingId` to `plant_field` in
`registry/field-work.ts:87-116` and `createPlantingWorkOrder`; require a live
`contractor_booking` with `productId === 'drill'`, matching `supplierId ===
fieldId`, and `dueDay..endDay` covering the current day; write the booking id
into `plantEffect.effectData` (`registry-work-order-planting.ts:887-912`) and
mark it consumed on completion; reject `UNKNOWN_BOOKING` /
`BOOKING_WINDOW_CLOSED` without seed or cash effects otherwise.

**Positive regression.** Booked F-002 week 6; `plant_field` with that
`contractorBookingId` on day 42 establishes the stand and retires the booking
exactly once.

**Negative regression.** `plant_field` on F-003 with F-002's booking id, or
outside the window, is rejected with no stand, no seed draw and no cash effect;
the booking remains recoverable.

## CD-08 — Medium — Observation omits service, field and quote history for bookings

**Evidence (source-verified).** `observe.ts:1503-1513` types the contractor
block as `bookings[]` with only `id`, `kind`, `dueDay`, `dueYearIndex`,
`amountCents`, plus `npcContractorCapacityPct`; `observe-views.ts:2372-2384`
builds exactly that. `productId` (service) and `supplierId` (field), crew days,
locked rate and 8-week quotes are absent from `buildObservation`; they live
only in `get_contractor_market` / `get_machinery_status`. Prompt §3 stages 10–11
expect the booked service/field, locked cost and quotes in observation.

**Exact fix.** Extend `observe.ts#Observation` contractor type and
`observe-views.ts` builder with `service`, `fieldId`, `weekIndex`, `crewDays`,
`ratePerAcre`, `quotedRatePerAcre`, `contractorScore` and a short 8-week drill
quote array; keep the existing keys for compatibility.

**Positive regression.** After booking, `get_observation` names the drill
booking's field and week and shows the standing used to quote it.

**Negative regression.** With no bookings the block is empty (not `undefined`)
and still publishes the current drill quote and standing.

## CD-09 — Low — `get_contractor_rate` is an advisory caller-supplied calculator

**Evidence (source-verified).** `registry/markets.ts#get_contractor_rate`
(195-220) computes `contractorRate(baseCents, remainingCapacityPct)` from
**caller arguments**; it reads no seed, week or farm state and is not called by
`hire_contractor`. It is an unwired helper behind a public tool, not a drill
loop.

**Exact fix.** Either deprecate/remove the entry at `markets.ts:195-220`, or
rewrite its invoke to derive `baseCents`/`remainingCapacityPct` from
`contractorWeekQuote(context.seed, 'drill', currentWeek)` and label the
description "calculator" so agents do not treat it as the binding quote.

**Positive regression.** Tool returns the same 2800¢-based quote as the booking
floor for seed `1`, week 6.

**Negative regression.** Caller-supplied `baseCents: 1` cannot produce a
below-market rate that `hire_contractor` would accept.

## CD-10 — High — Legacy `hire_contractor` call is a pure cash sink

**Evidence (source-verified).** With no `service`, `hire_contractor`
(`machinery.ts:900-952`) charges `contractorHireCents(acres, rate)` to
`contractor_expense` and cash and returns `legacy: true` — no work order, no
booking, no stand, no enabling check. The caller controls both acres and rate,
so an agent (or a mis-typed call omitting `service`) pays forever with no drill
effect.

**Exact fix.** Delete the legacy branch at `machinery.ts:900-952` and require a
non-empty `service` (return `VALIDATION_ERROR` with
`validServices: CONTRACTOR_SERVICES` otherwise). If compatibility is required,
route it through the same `bookOnly`/enabling path.

**Positive regression.** `hire_contractor({service:'drill', fieldId:'F-002',
startDay:42, acres:10})` books capacity; cost settles only when work is enabled
and performed.

**Negative regression.** `hire_contractor({acres:10, rateCentsPerAcre:280})`
returns `VALIDATION_ERROR`; cash, ledger and scheduled state are unchanged.

## CD-13 — Medium — Advertised written spec terms are validated then discarded

**Evidence (source-verified).** `hire_contractor` validates `boundaryId`,
`grade` (`machinery.ts:1017-1032`), `endDay` (`:1047-1064`) and the 25%
`cancellationPct` (`:1065-1080`), yet `bookingItem` (`:1149-1159`) persists
only `id`, `dueDay`, `dueYearIndex`, `kind`, `amountCents`, `productId`,
`quantity`, `unit`, `supplierId`. None of boundary, grade, end day, quoted
rate, crew-day capacity or crop/seed intent reaches Night settlement
(`coop-system.ts:280-399`) or observation (`observe-views.ts:2372-2384`).

**Exact fix.** Add a `contractorSpec` object to the `contractor_booking`
scheduled item in `registry/machinery.ts#hire_contractor` (1149-1159) carrying
every validated term plus `cropId`/`seedUnits`/`seedLotId` when known, and
consume it in `coop-system.ts#contractorBookingFieldEffect` and the observation
builder.

**Positive regression.** A booking with `boundaryId: 'north-4'`, `grade: 'A'`,
`endDay: 49` settles and observes with those exact terms intact.

**Negative regression.** A booking without a spec is rejected at
`VALIDATION_ERROR` or settles with `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT`;
no silent default terms are invented at Night.

## Fix order

1. CD-01 (tick safety + stand/value mint) and CD-10 (cash sink).
2. CD-07 (booking linkage) and CD-02 (honour reputation).
3. CD-04, CD-03, CD-08, CD-05, CD-13 (agent-facing parity/state completeness).
4. CD-06, CD-09 (schema/documentation drift).

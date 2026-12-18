# Findings and fixes — `trucking`

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Every finding below is **source-verified** against current code unless stated otherwise. No finding is runtime-probed. Severity uses the audit rubric: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

Summary: **0 Critical · 2 High · 7 Medium · 11 Low.**

---

<a id="trk-h1"></a>
## TRK-H1 (High) — Reused booking ids silently disable settlement

- **Evidence (source-verified).** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` builds `bookingPrefix = \`CONTRACTOR-${service}-${startDay}-\`` and takes the first unused sequence from *live* scheduled bookings (lines 615-621). The id therefore contains no year. `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` skips a due booking when `state.notices` already contains `NOTICE-CONTRACTOR-BOOKING-${item.id}` (lines 1154-1155), before its stale-window, cash and forfeiture checks (lines 1162-1215). Notices are never pruned from `state.notices` (no retention writer exists), so a later-year booking with the same service and `startDay` reuses the id and is skipped forever: it is never settled, never forfeited and never removed. `src/farmbench/engine/scoring.ts#outstandingObligationsCents` keeps counting its `amountCents` against NAV (lines 1565-1575), and `hireContractorToolEntry` counts it toward `FOUNDATION_BOUNDS.maxContractorTerms` (32, `state/foundation-seams.ts` line 16). The persisted deferral counter `contractor_booking_deferrals:<id>` is also shared across years.
- **Impact.** A second-year booking can be permanently stuck, permanently depressing NAV and capacity, and after enough reuses the hire path returns `BOOKING_LIMIT_EXCEEDED`. This is durable state corruption of the entity's own record.
- **Exact fix.** Include the booking year in the id: in `hireContractorToolEntry`, `const bookingPrefix = \`CONTRACTOR-${service}-${dueYearIndex}-${startDay}-\`` (compute `bookingYearIndex` before the prefix). For legacy items, keep reading `item.dueYearIndex ?? state.clock.yearIndex`. Alternatively key the settlement notice with `stableNoticeId(\`contractor-booking:${item.dueYearIndex ?? clock.yearIndex}:${item.id}\`)` and prune notices by year.
- **Positive regression.** Book and settle a year-0 trucking window for day 5; rebook the same service/day for year 1 and advance to its due day; expect a `CONTRACTOR_BOOKING_SETTLED` notice for the second booking and `state.scheduled` to no longer contain it.
- **Negative regression.** Two live bookings in different years must have distinct ids, and neither settlement may suppress the other.

---

<a id="trk-h2"></a>
## TRK-H2 (High) — Reused booking ids duplicate forfeiture/expiry notice ids

- **Evidence (source-verified).** `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` appends the literal id `NOTICE-CONTRACTOR-FORFEIT-${item.id}` (line 796). `settleDueContractorBookings` appends `NOTICE-CONTRACTOR-BOOKING-EXPIRED-${item.id}` (line 1177) and `NOTICE-CONTRACTOR-BOOKING-WINDOW-MISSED-${item.id}` (line 1205). `src/farmbench/engine/state/invariants.ts#assertUniqueIds` rejects duplicate notice ids (lines 1394-1397); it runs after every mutating tool in `src/farmbench/runner/dispatcher.ts` (lines 1618-1639) and at Night in `src/farmbench/engine/tick.ts` (lines 116-118). After a booking is forfeited or cancelled, a rebooking with the same service/`startDay` reuses the id; a second forfeiture duplicates the notice id. Through `cancel_contractor_booking` the second call is rejected as `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` (the booking can no longer be cancelled); a forfeiture inside the Night pass throws through `runTick` and is classified as a harness fault.
- **Impact.** Permanent inability to cancel, or a multi-year harness crash; both are invisible until the id is reused.
- **Exact fix.** Same root as TRK-H1; additionally make every notice id unique at the write site: `uniqueNoticeId(\`NOTICE-CONTRACTOR-FORFEIT-${item.id}\`, settled.notices)` (and the same for the expired/window-missed notices), or year-scope the ids. `src/farmbench/core/ids.ts#uniqueNoticeId` already exists and is used for the hire refusal notice (`hire-contractor.ts` lines 86-89).
- **Positive regression.** Forfeit a booking, rebook the same service/day, forfeit again: both notices exist with distinct ids and `assertStateInvariants` passes.
- **Negative regression.** A single forfeiture still emits exactly one notice, and the second cancel of the same booking still returns `UNKNOWN_BOOKING`.

---

<a id="trk-m1"></a>
## TRK-M1 (Medium) — Booked-share readers disagree on which week a booking consumes

- **Evidence (source-verified).** Three readers compute the farm's booked crew-days differently for the same booking:
  1. `hire-contractor.ts#bookedCrewDaysForWeek` (lines 113-140) prorates `item.quantity` over `[spec.startDay..spec.endDay]` weeks, and filters to `state.clock.yearIndex` only (line 123).
  2. `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` counts the full quantity at `item.weekIndex` in the service-week loop (lines 940-949) but at the `dueDay` week in the `contractorCapacity` loop (lines 976-985).
  3. `src/farmbench/engine/observe-views.ts#buildObservationTail` counts the full quantity at the `dueDay` week (lines 5435, 5518-5523).
  Night deferral rewrites `dueDay` (`coop-system.ts` lines 1220-1223, 1284-1288) but not `contractorSpec.startDay`/`weekIndex`, so the readers can even disagree about the same booking in the same week. A default booking (`endDay = startDay + 7`) spans two weeks, so the gate checks the full crew-days against the first week while the persisted drawdown shows only half there.
- **Impact.** The booked share the agent sees is not the share the gate enforces; a second booking can be admitted in a week where the physical pool is already over-committed.
- **Exact fix.** Persist one drawdown authority at booking time (for example `contractorSpec.crewDaysByWeek: Record<number, number>` or one scheduled row per week) and make `bookedCrewDaysForWeek`, `sharedMarketReport` and `buildObservationTail` all read it; never prorate from a caller window at read time, and key on `dueYearIndex` so next-year bookings are countable.
- **Positive regression.** An 8-day, 10-crew-day booking reports the same per-week drawdown from the hire gate, `get_shared_market` and `get_observation`.
- **Negative regression.** A booking deferred by one day keeps its original capacity week in every reader.

---

<a id="trk-m2"></a>
## TRK-M2 (Medium) — Immediate hire never persists its crew-day drawdown

- **Evidence (source-verified).** The immediate branch of `hireContractorToolEntry` (`hire-contractor.ts` lines 714-1316) calls `bookContractor` and then posts the ledger and a completed record-only work order, but it never appends a `contractor_booking` (or any other drawdown record) to `state.scheduled`. `bookedCrewDaysForWeek` (lines 113-140) reads only scheduled `contractor_booking` items. Two immediate hires in the same week therefore each see the untouched pool.
- **Impact.** The seeded physical pool can be over-subscribed by repeated immediate hires; capacity is not conserved. The economic effect is bounded because the hire delivers nothing, but any future consumer of the pool (rate, availability, other services) is mispriced.
- **Exact fix.** After a successful immediate hire, persist a consumed drawdown row (for example a `contractor_booking` with `settled: true` or a bounded `contractorDrawdowns` seam) carrying service, week, crew-days and year, and include it in `bookedCrewDaysForWeek`.
- **Positive regression.** With 6 free crew-days, a first immediate hire of 4 succeeds and a second immediate hire of 4 returns `CONTRACTOR_UNAVAILABLE`.
- **Negative regression.** The settled drawdown is released when its week ends and never suppresses a later year.

---

<a id="trk-m3"></a>
## TRK-M3 (Medium) — Trusted standing overstates bookable capacity in hints

- **Evidence (source-verified).** `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor` (lines 254-280) computes `availableCrewDays = floor(contractorAdjustedRemainingPct(quote, context) / 100 × pool)`, and `contractorAdjustedRemainingPct` applies the `0.8 + score/250` factor (lines 445-458, 535-547). It lacks the physical-free cap that `contractorAvailableCrewDays` applies (lines 464-477). `hire-contractor.ts#nextAvailableWeekForService` (lines 172-197) repeats the uncapped math, and `tools/registry/machinery.ts#contractorMarketView` publishes `availableCrewDays` from `floor(adjusted / 100 × pool)` (lines 472-474). For any week with raw remaining `R` in `(0, 83.34)` and score ≥ 85 (factor > 1.14), the adjusted figure exceeds the physical free crew-days, so the hint can name a week that `bookContractor` refuses.
- **Impact.** Misleading recovery hint at exactly the moment the agent is planning a rebooking; the agent can chase a week that cannot absorb its crew.
- **Exact fix.** Derive every hint from `contractorAvailableCrewDays(quote, context)` instead of `floor(adjusted / 100 × pool)` in `nextWeekWithCapacityFor`, `nextAvailableWeekForService` and `contractorMarketView`.
- **Positive regression.** At score 100, a week with 5 physical free crew-days and a 10-crew-day request is skipped by the hint.
- **Negative regression.** At score 50 the hint still equals the week the booking gate accepts.

---

<a id="trk-m4"></a>
## TRK-M4 (Medium) — Standing leaks into the charged rate instead of capacity only

- **Evidence (source-verified).** `src/farmbench/engine/contractor-capacity.ts#bookContractor` computes `remainingCapacityPct = contractorAdjustedRemainingPct(quote, context)` (lines 390-393) and prices `rateCents = contractorQuotedRateCents(quote.baseRateCents, remainingCapacityPct)` (lines 402-405). Because `contractorAdjustedRemainingPct` multiplies by `0.8 + score/250`, a high standing lowers the booked share used in the price curve and therefore lowers the price. The market views do the same (`machinery.ts` lines 428-439, 467-471; `foundation.ts` 950-999; `advanced-systems.ts` 3049-3065). `lat.md/machinery-labor.md` and the audit contract describe standing as a capacity/priority signal only.
- **Impact.** A trusted farm pays less *and* gets more capacity; a blacklisted farm pays more *and* gets less. The stated scope ("capacity only") is false, and the quote is not a pure function of regional scarcity.
- **Exact fix.** In `bookContractor`, price from `contractorRemainingCapacityPct(quote.poolCrewDays, quote.bookedCrewDays + ownBooked)` and use the reputation-adjusted figure only for `availableCrewDays` and published capacity. Mirror that split in `contractorWeekQuote`/the market views.
- **Positive regression.** For one seed/week, score 0 and score 100 produce the same `rateCents` and different `availableCrewDays`.
- **Negative regression.** At score 50 the rate is unchanged from today (factor exactly 1).

---

<a id="trk-m5"></a>
## TRK-M5 (Medium) — Three capacity contracts disagree in `npc_arena` runs

- **Evidence (source-verified).** `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` scales published remaining capacity by `farmContractorSharePct` when `contractorSource === 'npc_arena'` (lines 2985-2988, 3049-3055). `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` does not apply that share (lines 932-1001), `get_machinery_status` does not (`machinery.ts` 448-498), and `bookContractor` does not (`contractor-capacity.ts` 363-436). `contractorSource` is only a label derived from `competitors.length > 0` (`competitor-arena.ts` lines 236-251); the NPC `contractorCapacityPct` never reaches the booking gate.
- **Impact.** In a normal catalog run (`npc_arena`), `get_competitors` can report a fraction of the pool that `get_shared_market`, `get_machinery_status` and the hire gate will happily book beyond. The "shared contractor pool" is shared in the label only.
- **Exact fix.** Pick one authority: either pass the arena share into `bookContractor`/all reads and label it, or publish the raw seeded pool everywhere and expose the NPC share as a separate `npcSharePct` field. Do not scale one read only.
- **Positive regression.** For one state, `get_shared_market`, `get_competitors`, `get_machinery_status` and a booking attempt agree on remaining crew-days for `trucking`.
- **Negative regression.** Changing `contractorSource` from `seeded_regional_market` to `npc_arena` changes only declared labels, never a bookable number, unless the share is also applied at the gate.

---

<a id="trk-m6"></a>
## TRK-M6 (Medium) — `bookedCrewDays` is re-derived from standing-adjusted capacity

- **Evidence (source-verified).** `src/farmbench/tools/registry/machinery.ts#contractorMarketView` publishes `bookedCrewDays: Math.max(0, Math.round(quote.poolCrewDays * (1 - adjusted / 100)))` (lines 479-482), where `adjusted` includes the standing factor. At score 100 and a raw remaining of 50%, it publishes 40% booked although 50% is booked; at score 0 it publishes 60%. `seededBookedCrewDays` keeps the quote's honest value, but the main field does not.
- **Impact.** The agent's booked-share readout is wrong in both directions depending on standing, and it cannot be reconciled with `poolCrewDays − remainingCapacityPct` when the factor differs from 1.
- **Exact fix.** Publish `bookedCrewDays: quote.bookedCrewDays + ownBookedCrewDays` and keep `remainingCapacityPct` (adjusted) as a separate field with a `standingFactor` beside it.
- **Positive regression.** For one week, score 0 and score 100 show the same `bookedCrewDays` and different `remainingCapacityPct`.
- **Negative regression.** A real 5-crew-day booking raises `bookedCrewDays` by exactly 5.

---

<a id="trk-m7"></a>
## TRK-M7 (Medium) — Cancellation is advertised but dispatcher-gated on external labour

- `availableToolsForState` hides only `hire_contractor` when external labour is disabled (`src/farmbench/tools/registry.ts` line 1071), but `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` includes `cancel_contractor_booking` (lines 94-100) and `src/farmbench/runner/dispatcher.ts` refuses it with `EXTERNAL_LABOR_DISABLED` (lines 1194-1207).
- **Impact.** A booking present in state (restored run, changed policy, next-year booking) cannot be cancelled through the only cancellation tool, while the tool still appears in the advertised list. The booking can only settle in full or forfeit at Night.
- **Exact fix.** Either add the same `externalLaborAllowed` availability predicate to `cancel_contractor_booking`, or exempt cancellation from `EXTERNAL_LABOR_GATED_TOOLS` (it reduces exposure rather than creating it).
- **Positive regression.** With external labour disabled and an existing booking, cancelling succeeds and charges the 25% penalty (or the tool is absent from `availableToolsForState`).
- **Negative regression.** `hire_contractor` stays hidden and the dispatcher still refuses new hiring.

---

<a id="trk-l1"></a>
## TRK-L1 (Low) — Duplicated service authorities and a shared-market enum that drops services

- **Evidence (source-verified).** `src/farmbench/tools/registry/machinery.ts` defines its own `CONTRACTOR_SERVICES` (lines 401-411) and `CONTRACTOR_SERVICE_LABELS` (415-425), duplicating `contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`/`#CONTRACTOR_SERVICE_LABELS`. `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` (lines 179-187) omits `baling` and `drill`, yet `foundation.ts#sharedMarketReport` defaults `requestedService` to `'drill'` (line 918) and `get_shared_market`'s schema enum cannot select it.
- **Impact.** A new service can be added in one list and missed in another; `get_shared_market` cannot be asked for the drill block it returns by default.
- **Exact fix.** Re-export `CONTRACTOR_SERVICE_IDS`/`CONTRACTOR_SERVICE_LABELS` from `contractor-capacity.ts` in `machinery.ts`, and make `PUBLISHED_CONTRACTOR_SERVICES` the full nine-id list (or drop the enum and validate in the handler).
- **Positive regression.** `get_shared_market {service:'drill'}` returns the drill block.
- **Negative regression.** An unknown service still returns `VALIDATION_ERROR` with `allowedServices`.

---

<a id="trk-l2"></a>
## TRK-L2 (Low) — `ScheduledItemState.contractorSpec` omits persisted `startDay`

- **Evidence (source-verified).** `src/farmbench/engine/state/record-state.ts#ScheduledItemState.contractorSpec` (lines 92-106) declares `endDay` but not `startDay`; `hireContractorToolEntry` writes `startDay` (line 661) and readers use `spec.startDay ?? item.dueDay` (`hire-contractor.ts` lines 129, 453).
- **Impact.** The persisted shape and its declared type disagree; a refactor relying on the type would ignore the real start.
- **Exact fix.** Add `readonly startDay: number;` to the `contractorSpec` type.
- **Positive regression.** Typecheck covers the reads in `bookedCrewDaysForWeek` and the overlap check.
- **Negative regression.** Legacy items without `startDay` still fall back to `dueDay`.

---

<a id="trk-l3"></a>
## TRK-L3 (Low) — Observation quote type lists 4 of 9 services

- **Evidence (source-verified).** `src/farmbench/engine/observe.ts` `Observation.contractor.quotes` (lines 3289-3328) declares `spraying`, `combineHarvest`, `till` and `drill`; `buildObservationTail` emits `spraying`, `combineHarvest`, `drill`, `plant`, `till`, `hauling`, `tiling`, `baling`, `trucking` (`observe-views.ts` 5736-5807).
- **Impact.** A typed consumer cannot read `trucking` without a cast, and the type hides five real services.
- **Exact fix.** Type `quotes` as `Partial<Record<ContractorService, ContractorQuoteView>>` or add every emitted service.
- **Positive regression.** `observation.contractor.quotes.trucking` typechecks.
- **Negative regression.** No runtime payload changes.

---

<a id="trk-l4"></a>
## TRK-L4 (Low) — Two-argument penalty helper uses a different basis from live cancellation

- **Evidence (source-verified).** `contractor-capacity.ts#cancellationPenaltyCents(rateCents, crewDays)` = `round(rate × crewDays × 0.25)` (lines 480-491); live cancellation uses `cancellationPenaltyFromCostCents(lockedCost)` = 25% of `rate × acres` (lines 496-500; `coop-system.ts` 728-733; `machinery.ts` 2006). Since `crewDays = ceil(acres/10)`, calling the two-argument helper with a real booking's crew-days yields about 2.5% of the real cost, not 25%.
- **Impact.** A public helper that looks authoritative can understate the forfeiture 10×; all live callers happen to use the cost-based alias.
- **Exact fix.** Change the helper to take `lockedCostCents` (or rename to `cancellationPenaltyFromRateAndCrewDays` and document the crew-day basis), and keep one exported penalty authority.
- **Positive regression.** For a booking, the helper and the cancel debit agree.
- **Negative regression.** A caller passing crew-days cannot mistake the result for the locked-cost penalty.

---

<a id="trk-l5"></a>
## TRK-L5 (Low) — Immediate trucking requires and echoes a lot/bushels it neither reserves nor consumes

- **Evidence (source-verified).** `hireContractorToolEntry` requires `lotId` and positive `bushels` covered by the lot for `hauling`/`trucking` (lines 802-845) and returns `recordedLotId`, `recordedBushels`, `dest` and `distanceKmBasis` (lines 1295-1303), but there is no inventory reservation or consumption on the hire. The same lot and bushels can be recorded by repeated hires.
- **Impact.** The echo can be mistaken for delivery evidence, and the requirement suggests the hire moves grain when it does not. It is not a double-move (the real `haul_load` path owns the movement and its reservations).
- **Exact fix.** For `RECORDED_ONLY_CONTRACTOR_SERVICES`, either drop the lot/bushels requirement (they are unused) or persist a bounded non-reserving reference and name it `recordedOnlyLotRef` with an explicit `reservesInventory: false` field.
- **Positive regression.** Two trucking hires on one lot report both as recorded-only with `reservesInventory: false`, and the lot quantity is unchanged.
- **Negative regression.** The real `haul_load` path still needs a same-day delivery booking and moves the lot exactly once.

---

<a id="trk-l6"></a>
## TRK-L6 (Low) — `contractorRate` throws at 0% remaining

- **Evidence (source-verified).** `commercial-helpers.ts#contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` when `remainingCapacityPct <= 0` (lines 20-22). `bookContractor` returns a typed refusal instead of calling it at 0 (`contractor-capacity.ts` 401-435), and current direct callers guard (`machinery.ts` 436-438; `foundation.ts` 957-961; `advanced-systems.ts` 3059-3065; `hire-contractor.ts` 162-169). A future unguarded caller would surface a `RangeError` rather than a tool result.
- **Impact.** Latent harness-class failure at the market boundary; no current caller hits it.
- **Exact fix.** Return the ceiling rate (or a typed `{code:'CONTRACTOR_UNAVAILABLE'}` result) at 0, leaving explicit guards at call sites that need to distinguish it.
- **Positive regression.** `contractorRate(900, 0)` returns 2,250 without throwing.
- **Negative regression.** `contractorRate(900, 1)` is unchanged and monotone.

---

<a id="trk-l7"></a>
## TRK-L7 (Low) — Booking invariants do not validate the spec or its arithmetic

- **Evidence (source-verified).** `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` for `contractor_booking` (lines 755-775) checks positive integer `amountCents`/`quantity`, a known `productId` and a real `supplierId`. It does not check `dueDay` 1..365, `dueYearIndex`, `contractorSpec` (service/field/week/crewDays/acres/startDay/endDay/rate), or that `amountCents === round(ratePerAcreCents × acres)`.
- **Impact.** A malformed or forged booking survives to Night, where settlement can throw or misattribute.
- **Exact fix.** Validate the spec against the item (field id equal to `supplierId`, week matching `startDay`, `crewDays = max(1, ceil(acres/10))`, `amountCents = round(rate × acres)`, `1 ≤ dueDay ≤ 365`) and reject unknown services.
- **Positive regression.** A booking with a forged `acres`/`amountCents` pair is rejected at the boundary.
- **Negative regression.** A legacy booking without `contractorSpec` still validates.

---

<a id="trk-l8"></a>
## TRK-L8 (Low) — `acres` is advertised and validated, then discarded

- **Evidence (source-verified).** `hireContractorToolEntry` rejects fractional/oversized `acres` (lines 349-369) then sets `const acres = field.acres` (line 372) for every service. The provider schema advertises `acres`.
- **Impact.** For a recorded-only service the caller cannot hire less than the whole field, and the argument silently does nothing; for real-effect services the comment justifies whole-field settlement.
- **Exact fix.** Honour a smaller whole-acre request for recorded-only services (it is only a rate basis there), or state the whole-field override in the schema description and echo the ignored value.
- **Positive regression.** A 10-acre trucking hire on a 40-acre field charges `rate × 10`.
- **Negative regression.** Fractional or over-field acres are still `VALIDATION_ERROR`/`CAPACITY_EXCEEDED`.

---

<a id="trk-l9"></a>
## TRK-L9 (Low) — Documentation drift in the design graph and audit contract

- **Evidence (source-verified).** `lat.md/machinery-labor.md` line 81 says `applyContractorBookings` "posts the bookings", but `contractor-capacity.ts#applyContractorBookings` (lines 503-515) is pure and returns a remaining percentage. The same doc names `src/farmbench/engine/labour-system.ts` while the source file is `src/farmbench/engine/labor-system.ts`. The audit prompt describes a "9-week-ahead booking scan"; the source has an 8-week quote surface and an 8-week scan (`machinery.ts` 455, 659; `hire-contractor.ts` 503-538; `contractor-capacity.ts` 420).
- **Impact.** An agent or maintainer can believe capacity is posted by a pure helper and can plan on a horizon that does not exist.
- **Exact fix (documentation only).** Correct the `applyContractorBookings` sentence, the file name, and the horizon wording to 8 weeks (or extend the code if 9 is intended).
- **Positive regression.** A doc check confirms `applyContractorBookings` is pure and the horizon is 8.
- **Negative regression.** No source behavior changes.

---

<a id="trk-l10"></a>
## TRK-L10 (Low) — `index` is adjusted in one market view and raw in others

- **Evidence (source-verified).** `contractor-capacity.ts#contractorWeekQuote` sets `index: regionalContractorIndex(remainingCapacityPct)` from the raw quote (lines 354); `machinery.ts#contractorMarketView` overrides it with `regionalContractorIndex(adjusted)` (line 487); `foundation.ts` (lines 954-961) and `advanced-systems.ts` (lines 3056-3066) keep the raw value while overriding `remainingCapacityPct`.
- **Impact.** The same named field means different things on different surfaces.
- **Exact fix.** Compute `index` from the same remaining figure each surface publishes (and say which in the description).
- **Positive regression.** For one state, `index` is consistent with the published `remainingCapacityPct` on all surfaces.
- **Negative regression.** At neutral standing the value is unchanged.

---

<a id="trk-l11"></a>
## TRK-L11 (Low) — No trucking booking alert names the delivery path

- **Evidence (source-verified).** `observe-alerts.ts#contractorBookingAlerts` covers `baling`, `plant` and `drill` (lines 2921-2976); `#tillBookingAlerts` covers `till` (2898-2919); `#scheduledDeadline` attaches `enablingTool` only for `plant`/`drill` (lines 546-572). A `trucking` (or `hauling`) booking gets only the generic scheduled deadline with `amountCents`, no `haul_load`/`schedule_delivery` hint, and no alert.
- **Impact.** The agent sees a payable deadline without the next action, while the observation row does carry `nextEnablingTool`.
- **Exact fix.** Extend `scheduledDeadline` (or `contractorBookingAlerts`) to attach `contractorServiceEnablingTool(item.productId)` for every contractor booking, and emit a recorded-only alert for trucking/hauling naming `schedule_delivery`/`haul_load`.
- **Positive regression.** A live trucking booking produces a deadline/alert with `enablingTool: 'haul_load'`.
- **Negative regression.** Till/bale/plant alerts keep their current text and tools.

---

## Ranking rationale

- No **Critical** is claimed: no money-minting path was found, and the two High defects require either a second year or a cancel/rebook sequence to manifest; within one 365-day season the hire, settlement and observation behave as documented.
- The High findings are durable-state/harness defects that the stage-3/9 gates explicitly ask about (survive the year boundary, repeat the cycle).
- The Medium findings all misstate or fail to conserve capacity, or make an advertised control unreachable; each has a concrete agent-facing consequence.
- The Low findings are schema, helper, documentation and readout drift with no live settlement error.

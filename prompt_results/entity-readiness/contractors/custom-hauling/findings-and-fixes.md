# Findings and fixes — `hauling`

Audit record: seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` canonical home-place farm (F-001 40 acres, 10,000,000c cash, `grain_truck_25t`, contractor standing 50) · horizon 365 days / 1,460 ticks · runtime not re-probed (no operator authorization).

Every finding is **source-verified** against current code unless stated otherwise. No test was run and no live model provider was called. Severity rubric: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

**Summary: 0 Critical · 3 High · 8 Medium · 10 Low.**

| ID | Sev | Title |
|---|---|---|
| [HL-H1](#hl-h1) | High | Weekly crew-day drawdown is not durable |
| [HL-H2](#hl-h2) | High | Booking identity is recycled, corrupting notices and settlement |
| [HL-H3](#hl-h3) | High | Capacity-shortfall hint promises a contractor haul that cannot clear the queue |
| [HL-M1](#hl-m1) | Medium | Standing leaks into the charged rate, not capacity only |
| [HL-M2](#hl-m2) | Medium | Availability hints ignore the physical-free cap the gate applies |
| [HL-M3](#hl-m3) | Medium | Cross-year bookings do not draw down the target year's pool |
| [HL-M4](#hl-m4) | Medium | Multi-week bookings are capacity-checked on the first week only |
| [HL-M5](#hl-m5) | Medium | `acres` is validated then silently discarded |
| [HL-M6](#hl-m6) | Medium | Immediate recorded-only hires persist no durable record |
| [HL-M7](#hl-m7) | Medium | The NPC-arena contractor share is applied by one read only |
| [HL-M8](#hl-m8) | Medium | Booking/quote readouts re-derive different capacity numbers |
| [HL-L1](#hl-l1) | Low | Duplicated service authorities; shared-market enum incomplete |
| [HL-L2](#hl-l2) | Low | `contractorSpec` type omits persisted `startDay` |
| [HL-L3](#hl-l3) | Low | Two-argument penalty helper uses a different basis |
| [HL-L4](#hl-l4) | Low | `contractorHireCents` has no production caller |
| [HL-L5](#hl-l5) | Low | Immediate haul echoes a lot and bushels it neither reserves nor consumes |
| [HL-L6](#hl-l6) | Low | No hauling/trucking booking alert or enabling tool on the deadline |
| [HL-L7](#hl-l7) | Low | Repeated refusals mint suffixed twin notices |
| [HL-L8](#hl-l8) | Low | Observation quote type declares 4 of 9 emitted services |
| [HL-L9](#hl-l9) | Low | Booking invariants do not validate the spec or its arithmetic |
| [HL-L10](#hl-l10) | Low | Documentation drift in the design graph |

---

<a id="hl-h1"></a>
## HL-H1 (High) — Weekly crew-day drawdown is not durable

- **Evidence (source-verified).** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` calls `bookContractor` on the immediate branch (714–747), then posts the ledger, appends a completed inert work order and adjusts standing (1211–1276) without ever appending a `contractor_booking` or any other drawdown row to `state.scheduled` (`scheduled` is written only at 677 in the future branch). `hire-contractor.ts#bookedCrewDaysForWeek` (113–140) reads only `scheduled` `contractor_booking` items. Separately, `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` deletes a booking once settled (1435–1437), so its crew-days stop counting for the rest of the week. `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` draws a 51–69 crew-day weekly pool for hauling.
- **Impact.** The "physical pool that money cannot buy away" is not conserved. With the opening 10,000,000c the 28,000c base hire on F-001 can repeat ~357 times in one week, while the pool physically supports 12–17 hires of 4 crew-days. Immediate hires also avoid the rising rate curve, and re-booking after settlement reuses capacity.
- **Exact fix.** Persist one weekly consumption authority. In `hire-contractor.ts#hireContractorToolEntry`, after every successful `bookContractor`, append a consumed row (e.g. a `contractor_booking` with `settled: true`, or a bounded `contractorDrawdowns` seam on `ExtendedSystemsState` keyed `service:yearIndex:weekIndex`) carrying service, week, year and crew-days. Make `bookedCrewDaysForWeek` read it and `settleDueContractorBookings` keep the consumed row (or re-key it as consumed) instead of releasing capacity. Add the seam to `assertScheduledItems` or a new bounded validator.
- **Positive regression.** With 6 free crew-days in a week, a first immediate hire of 4 succeeds and a second immediate hire of 4 returns `CONTRACTOR_UNAVAILABLE`; a settled booking still counts against its week.
- **Negative regression.** At the start of a new week the consumed drawdown resets (weekly pool), and a booking in another year never suppresses this year's pool.

---

<a id="hl-h2"></a>
## HL-H2 (High) — Booking identity is recycled, corrupting notices and settlement

- **Evidence (source-verified).** `hire-contractor.ts` builds `bookingPrefix = \`CONTRACTOR-${service}-${startDay}-\`` and takes the first unused sequence from *live* scheduled bookings only (615–621), so the id contains no year and is reused once the prior item is gone. `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` appends the literal `NOTICE-CONTRACTOR-FORFEIT-${item.id}` with no uniqueness check (796). `src/farmbench/engine/state/invariants.ts#assertUniqueIds` rejects duplicate notice ids (1394–1397); `src/farmbench/runner/dispatcher.ts` runs it after every mutating tool and returns `VALIDATION_ERROR` `INVARIANT_VIOLATION` (1618–1639). `settleDueContractorBookings` skips any due item whose `NOTICE-CONTRACTOR-BOOKING-${item.id}` already exists (1154–1155), and that notice is never pruned. The deferral counter `contractor_booking_deferrals:<id>` is also shared across reuse (1225–1230, 1289–1295).
- **Impact.** Reachable on day 1–3 of year 0: book a future window, cancel it, rebook the same service/start day (id reused), then cancel again → the second cancel is rejected with `INVARIANT_VIOLATION` and the agent must settle 100% or let it lapse instead of paying the 25% term (up to 21,000c extra on the opening field). In a later year a recycled id with an existing settlement notice is never settled or removed: it stays a permanent NAV liability and pool reservation, and the `maxContractorTerms` cap leaks. Deferral counts carry over.
- **Exact fix.** Make booking ids unique for the run, not the live set: in `hireContractorToolEntry`, compute `bookingYearIndex` before the prefix and use `CONTRACTOR-${dueYearIndex}-${service}-${startDay}-<seq>` with a persisted high-water sequence (`nextSequenceAfter` from `src/farmbench/core/ids.ts` over all prior ids, not just live ones). Additionally key notices with the absolute day: `stableNoticeId(\`contractor-booking:${item.dueYearIndex ?? clock.yearIndex}:${item.id}\`)` in `settleBookingForfeiture`, `settleDueContractorBookings` (expired/window-missed/deferred) and the settlement guard, or prune notices by year.
- **Positive regression.** Cancel, rebook the same service/day and cancel again: both forfeiture notices exist with distinct ids, the second cancel posts its 25%, and `assertStateInvariants` passes. Book and settle day 5 in year 0, rebook day 5 in year 1 and advance: the year-1 booking settles and leaves `scheduled`.
- **Negative regression.** Two live bookings in different years have distinct ids and neither settlement suppresses the other; a single forfeiture still emits exactly one notice; a second cancel of the same (already removed) booking still returns `UNKNOWN_BOOKING`.

---

<a id="hl-h3"></a>
## HL-H3 (High) — Capacity-shortfall hint promises a contractor haul that cannot clear the queue

- **Evidence (source-verified).** `src/farmbench/engine/scheduler/index.ts` emits `CAPACITY_SHORTFALL` with `enablingTool: 'hire_contractor'` for every order that lacks a machine, operator or slot (1378–1401). For a `haul` order a `hauling` hire is recorded-only (`hire-contractor.ts:628-712, 1288-1294`; `coop-system.ts:1393-1400`): it creates no dispatchable work order (the synthetic order is inserted complete and never dispatched), frees no operator or machine, and does not enter `capacityResourcesForState` (`scheduler/capacity.ts`). The real haul still needs a serviceable haul-capable truck and an operator (`logistics.ts:1108-1133, 1182-1228`).
- **Impact.** The agent follows the engine's own recovery hint, pays 28,000c+ and the queued haul remains queued. This is materially misleading at the exact recovery moment, and the money is unrecoverable.
- **Exact fix.** In `scheduler/index.ts` (1378–1401), choose the hint by operation: for `haul`, name `repair_machine`/`activate_work_order`/`refuel` (or omit the hint) unless a future contractor-haul implementation can actually produce a haul order; keep `hire_contractor` for combine/spray/till/tiling. The same mapping should be applied anywhere `contractorServiceEnablingTool` is used for a haul shortfall.
- **Positive regression.** A queued haul with a broken truck surfaces a hint that leads to a cleared queue (`repair_machine` then `activate_work_order`), and hiring `hauling` is not suggested.
- **Negative regression.** A queued harvest shortfall still names `hire_contractor`, and a contractor harvest hire still completes the field work.

---

<a id="hl-m1"></a>
## HL-M1 (Medium) — Standing leaks into the charged rate, not capacity only

- **Evidence (source-verified).** `contractor-capacity.ts#bookContractor` computes `remainingCapacityPct = contractorAdjustedRemainingPct(quote, context)` and prices `contractorQuotedRateCents(quote.baseRateCents, remainingCapacityPct)` (390–405). `contractorAdjustedRemainingPct` multiplies by `0.8 + score/250` (445–458, 535–547). The market views do the same (`machinery.ts:463-471`, `foundation.ts:950-961`, `advanced-systems.ts:3049-3066`). `lat.md/machinery-labor.md:87` calls standing "only a priority signal".
- **Impact.** Trusted standing both raises bookable capacity and lowers the rate by up to ~11% at mid-capacity; low standing does the reverse. The quote is not a pure function of regional scarcity, and the documented contract is false.
- **Exact fix.** In `bookContractor`, price from `contractorRemainingCapacityPct(quote.poolCrewDays, quote.bookedCrewDays + ownBookedCrewDays)` and use the reputation-adjusted figure only for `availableCrewDays` and the published capacity fields; mirror the split in `contractorMarketView`, `sharedMarketReport` and `competitorsTool`.
- **Positive regression.** For one seed/week, score 0 and score 100 produce identical `rateCents` and different `availableCrewDays`.
- **Negative regression.** At score 50 the rate is unchanged from today.

---

<a id="hl-m2"></a>
## HL-M2 (Medium) — Availability hints ignore the physical-free cap the gate applies

- **Evidence (source-verified).** `contractor-capacity.ts#nextWeekWithCapacityFor` computes `floor((adjusted/100) × pool)` (254–280) without `contractorAvailableCrewDays`'s cap at the physical free percentage (464–477). `hire-contractor.ts#nextAvailableWeekForService` repeats the uncapped math (172–197), and `machinery.ts#contractorMarketView` publishes `availableCrewDays = floor((adjusted/100) × poolCrewDays)` and derives `nextAvailableWeek` from it (472–474, 490–494). Observation uses the capped helper (`observe-views.ts:5536-5540`).
- **Impact.** At standing ≥ 85 and a raw remaining in (0, ~83)%, the hint can name a week the booking gate refuses; the market read says crew-days are available when they are not.
- **Exact fix.** Derive every hint from `contractorAvailableCrewDays(quote, context)` in `nextWeekWithCapacityFor`, `nextAvailableWeekForService` and `contractorMarketView`, and publish that number rather than the uncapped floor.
- **Positive regression.** At score 100, a week with 5 physical free crew-days is skipped when the request is 10 crew-days.
- **Negative regression.** At score 50 the hint equals the week the gate accepts.

---

<a id="hl-m3"></a>
## HL-M3 (Medium) — Cross-year bookings do not draw down the target year's pool

- **Evidence (source-verified).** `hire-contractor.ts#bookedCrewDaysForWeek` filters `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` (118–124), while the booking may be for `bookingYearIndex = state.clock.yearIndex + 1` when `startDay < state.clock.day` (496–500). At booking time the context therefore ignores earlier next-year bookings.
- **Impact.** Multiple bookings for the same week of next year can be admitted beyond the pool; the drawdown only applies once the clock enters that year.
- **Exact fix.** Pass the target year into the drawdown reader (`bookedCrewDaysForWeek(state, service, weekIndex, yearIndex)`) and compare `dueYearIndex` to that target year in every caller (booking gate, market views, observation).
- **Positive regression.** On day 300, two bookings for next year's week 5 count against each other and the second is refused when the pool is short.
- **Negative regression.** A next-year booking still never suppresses this year's capacity.

---

<a id="hl-m4"></a>
## HL-M4 (Medium) — Multi-week bookings are capacity-checked on the first week only

- **Evidence (source-verified).** `hire-contractor.ts` defaults `endDay = min(365, startDay + 7)` (420–437), so the default window spans two weeks, and `bookedCrewDaysForWeek` splits the crew-days across them for later reads (125–139). `bookContractor` is called only with `weekIndex: startWeek` (546–557), so the second week's share is never checked at booking time.
- **Impact.** A booking can overdraw the second week; the gate and the published drawdown disagree.
- **Exact fix.** Either restrict a booking window to a single market week (`endDay < startDay + 7` or same `floor((day-1)/7)`), or allocate crew-days per week at booking time and check each week in turn (`bookContractor` per week or a new multi-week check) before persisting.
- **Positive regression.** A window spanning a full first week and an exhausted second week is refused with `CONTRACTOR_UNAVAILABLE` and the second week named.
- **Negative regression.** A single-week booking behaves exactly as today.

---

<a id="hl-m5"></a>
## HL-M5 (Medium) — `acres` is validated then silently discarded

- **Evidence (source-verified).** `hire-contractor.ts` rejects fractional/oversized `acres` (349–369) then sets `const acres = field.acres` (372) for every service, immediate and future. No `ignoredArgs` entry records the discard (contrast the rate echo at 605–612 and 772–776).
- **Impact.** An agent that asks for 10 acres of a 40-acre field is charged for 40 and told nothing; this violates the ignored-argument policy (`lat.md/tool-domains.md#Ignored argument policy`).
- **Exact fix.** For recorded-only services honour the requested whole-acre amount as the rate basis (crew-days already derive from it), or if whole-field settlement is required, echo `ignoredArgs: { acres: requestedAcres }` and state the override in the tool description.
- **Positive regression.** A 10-acre trucking hire on a 40-acre field charges `rate × 10`.
- **Negative regression.** Fractional or over-field acres still return `VALIDATION_ERROR`/`CAPACITY_EXCEEDED`, and a whole-field hire still charges the full field.

---

<a id="hl-m6"></a>
## HL-M6 (Medium) — Immediate recorded-only hires persist no durable record

- **Evidence (source-verified).** `hire-contractor.ts` (1211–1316) persists only the ledger posting, the inert completed order and the standing move. The returned `recordedLotId`, `recordedBushels`, `dest`, `distanceKmBasis`, `distanceChargeCount`, `crewDays` and `recordedOnly` are response fields, not state. `workforce.ts#recordedOnlyContractorBookingsForState` (1326–1344) reads only `scheduled` bookings, so an immediate hire is never disclosed there.
- **Impact.** The claimed "booked cost and crew-day ledger" does not exist for immediate hires; an agent or downstream reader cannot reconstruct what was recorded, and there is no cancellation/penalty identity for it.
- **Exact fix.** Persist the immediate hire as a settled `contractor_booking` row (or a bounded `contractorHires` record) carrying service, field, week, year, crew-days, acres, rate, locked cost, `effectKind` and an optional non-reserving lot reference; include it in `recordedOnlyContractorBookingsForState` and `bookedCrewDaysForWeek`.
- **Positive regression.** After an immediate haul, `get_labour_status.recordedOnlyContractorBookings` lists it with `effectKind: 'recorded_only'` and its crew-days count against the week.
- **Negative regression.** The ledger still has exactly one posting and the grain lot is unchanged.

---

<a id="hl-m7"></a>
## HL-M7 (Medium) — The NPC-arena contractor share is applied by one read only

- **Evidence (source-verified).** `advanced-systems.ts#competitorsTool` scales published remaining capacity by `farmContractorSharePct` when `contractorSource === 'npc_arena'` (2985–2988, 3049–3055). `foundation.ts#sharedMarketReport` does not (928–1010), `machinery.ts#contractorMarketView` does not (448–498), and `bookContractor` does not (`contractor-capacity.ts:363-436`). `contractorSource` is only a label derived from `competitors.length > 0` (`competitor-arena.ts:236-251`).
- **Impact.** In a normal catalog run `get_competitors` reports a fraction of the pool that `get_shared_market`, `get_machinery_status` and the booking gate will book beyond. The "shared" pool is shared in the label only.
- **Exact fix.** Pick one authority: either thread the arena share into `bookContractor` and every read, or publish the raw seeded pool everywhere and expose the NPC share as a separate `npcSharePct` field. Do not scale one read only.
- **Positive regression.** For one state, `get_shared_market`, `get_competitors`, `get_machinery_status` and a booking attempt agree on remaining crew-days for hauling.
- **Negative regression.** Switching `contractorSource` between the two labels changes only declared labels unless the share is also applied at the gate.

---

<a id="hl-m8"></a>
## HL-M8 (Medium) — Booking/quote readouts re-derive different capacity numbers

- **Evidence (source-verified).** (1) `machinery.ts#contractorMarketView` publishes `bookedCrewDays = round(pool × (1 − adjusted/100))` (479–482), which is standing-adjusted, while `seededBookedCrewDays` keeps the raw value; it also overrides `index` with `regionalContractorIndex(adjusted)` (487) whereas `contractorWeekQuote` and the shared-market/competitor rows keep the raw index (354; `foundation.ts:954-961`; `advanced-systems.ts:3056-3066`). (2) `observe-views.ts` re-prices each booking with `contractorWeekQuote(seed, service, weekIndex)` and no `yearIndex` (5458–5462, 5481–5485), so year ≥ 1 reads year 0; it derives `weekIndex` from `dueDay` (5435) rather than `item.weekIndex`; it passes only that booking's `quantity` to the capacity helper (5463); and `bookingsRemainingCapacityPct` is the minimum of those isolated values (5812–5817). (3) `workforce.ts#crewPoolStatus` (1239–1273) ignores the agent's own bookings entirely.
- **Impact.** The booked share, index and remaining capacity the agent sees differ by tool and can be reconciled with neither the gate nor each other; a deferred booking is reported in the wrong week.
- **Exact fix.** Persist one per-week drawdown (HL-H1/HL-M3) and have every read use it with the same year and week fields; publish `bookedCrewDays` as `quote.bookedCrewDays + own`, keep `remainingCapacityPct` (adjusted) separate with a `standingFactor`, and compute `index` from the same remaining figure everywhere.
- **Positive regression.** For one state and year, `get_contractor_market`, `get_machinery_status`, `get_shared_market`, `get_competitors` and `get_observation` report the same booked crew-days and index for hauling.
- **Negative regression.** At score 50 and one live booking, every surface equals `pool − seededBooked − bookingCrewDays`.

---

<a id="hl-l1"></a>
## HL-L1 (Low) — Duplicated service authorities; shared-market enum incomplete

- **Evidence (source-verified).** `machinery.ts` declares its own `CONTRACTOR_SERVICES` (401–411) and `CONTRACTOR_SERVICE_LABELS` (415–425), duplicating `contractor-capacity.ts#CONTRACTOR_SERVICE_IDS` (27–37) and `#CONTRACTOR_SERVICE_LABELS` (40–52). `advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` (179–187) omits `baling` and `drill`, while `foundation.ts#sharedMarketReport` defaults to `'drill'` (918) and the `get_shared_market` schema enum is that same list (223–234).
- **Impact.** A service added or relabelled in one list can be missed in another; `get_shared_market` returns a `drill` block by default that it cannot be asked for explicitly, and can never show `baling`.
- **Exact fix.** Re-export `CONTRACTOR_SERVICE_IDS`/`CONTRACTOR_SERVICE_LABELS` from `contractor-capacity.ts` in `machinery.ts`, and make `PUBLISHED_CONTRACTOR_SERVICES` the full nine-id list (or drop the enum and validate in the handler).
- **Positive regression.** `get_shared_market {service:'drill'}` and `{service:'baling'}` return their blocks; labels are identical in `get_labour_status` and `get_machinery_status`.
- **Negative regression.** An unknown service still returns `VALIDATION_ERROR` with `allowedServices`.

---

<a id="hl-l2"></a>
## HL-L2 (Low) — `contractorSpec` type omits persisted `startDay`

- **Evidence (source-verified).** `record-state.ts#ScheduledItemState.contractorSpec` declares `endDay` but not `startDay` (92–106); `hire-contractor.ts` writes `startDay` (661) and readers use `spec.startDay ?? item.dueDay` (129–133, 453).
- **Impact.** The persisted shape and its declared type disagree; a refactor trusting the type would ignore the real start.
- **Exact fix.** Add `readonly startDay: number;` to the `contractorSpec` type.
- **Positive regression.** Typecheck covers the reads in `bookedCrewDaysForWeek` and the overlap check.
- **Negative regression.** Legacy items without `startDay` still fall back to `dueDay`.

---

<a id="hl-l3"></a>
## HL-L3 (Low) — Two-argument penalty helper uses a different basis

- **Evidence (source-verified).** `contractor-capacity.ts#cancellationPenaltyCents(rateCents, crewDays) = round(rate × crewDays × 0.25)` (480–491); live cancellation uses `cancellationPenaltyFromCostCents(lockedCost)` = 25% of `rate × acres` (496–500; `coop-system.ts:729-733`; `machinery.ts:2006`). Since `crewDays = ceil(acres/10)`, the two-arg helper yields roughly 2.5% of the real cost for a real booking, not 25%.
- **Impact.** A public helper that looks authoritative can understate the forfeiture tenfold; live callers happen to use the cost-based alias.
- **Exact fix.** Change the helper to take `lockedCostCents`, or rename it `cancellationPenaltyFromRateAndCrewDays` and document the crew-day basis, keeping one exported penalty authority.
- **Positive regression.** For a booking, the helper and the cancel debit agree.
- **Negative regression.** A caller passing crew-days cannot mistake the result for the locked-cost penalty.

---

<a id="hl-l4"></a>
## HL-L4 (Low) — `contractorHireCents` has no production caller

- **Evidence (source-verified).** `src/farmbench/engine/equipment-acquisition.ts#contractorHireCents` (109–115) is referenced only by `tests/unit/engine/equipment-market-storage-calibration.test.ts` (9, 29, 84); no engine or tool path calls it.
- **Impact.** A dead helper suggests a second pricing authority that nothing enforces.
- **Exact fix.** Delete it, or route the hire path through it (`costCents = contractorHireCents(acres, ratePerAcre)` in `hire-contractor.ts:777,1211`) so there is one multiply.
- **Positive regression.** If wired, the ledger amount equals `contractorHireCents(acres, rate)`.
- **Negative regression.** Removing it changes no settlement.

---

<a id="hl-l5"></a>
## HL-L5 (Low) — Immediate haul echoes a lot and bushels it neither reserves nor consumes

- **Evidence (source-verified).** `hire-contractor.ts` requires `lotId` and positive `bushels` covered by the lot for `hauling`/`trucking` (802–845) and returns `recordedLotId`, `recordedBushels`, `dest` and `distanceKmBasis` (1295–1303), with no reservation or consumption. `haulReservedQuantity`/`cropShareReservedQuantity` are not consulted (contrast `haul_load`, `logistics.ts:996-1031`).
- **Impact.** The echo can be mistaken for delivery evidence; the same lot and bushels can be recorded repeatedly. It is not a double-move because the real path owns movement and reservations.
- **Exact fix.** For recorded-only services either drop the lot/bushels requirement (they are unused) or persist a bounded non-reserving reference named `recordedOnlyLotRef` with `reservesInventory: false`.
- **Positive regression.** Two hauling hires on one lot both report recorded-only with `reservesInventory: false`, and the lot quantity is unchanged.
- **Negative regression.** `haul_load` still requires a same-day delivery booking and moves the lot exactly once.

---

<a id="hl-l6"></a>
## HL-L6 (Low) — No hauling/trucking booking alert or enabling tool on the deadline

- **Evidence (source-verified).** `observe-alerts.ts#contractorBookingAlerts` covers `baling`, `plant` and `drill` (2921–2976); `tillBookingAlerts` covers `till` (2898–2919); `scheduledDeadline` attaches `enablingTool` only for `plant`/`drill` (546–572). A `hauling`/`trucking` booking gets a generic deadline with `amountCents` and no next action and no alert, even though the observation row carries `nextEnablingTool`.
- **Impact.** In the alert-first view a recorded-only haul booking is only a payable; the delivery path is not named.
- **Exact fix.** Attach `contractorServiceEnablingTool(item.productId)` for every contractor booking in `scheduledDeadline`, and emit a recorded-only alert for hauling/trucking naming `schedule_delivery`/`haul_load`.
- **Positive regression.** A live hauling booking produces a deadline/alert with `enablingTool: 'haul_load'`.
- **Negative regression.** Till/bale/plant alerts keep their current text and tools.

---

<a id="hl-l7"></a>
## HL-L7 (Low) — Repeated refusals mint suffixed twin notices

- **Evidence (source-verified).** `hire-contractor.ts#withContractorRefusalNotice` uses `uniqueNoticeId(\`NOTICE-CONTRACTOR-REFUSAL-${year}-${day}\`, state.notices)` (80–105); `core/ids.ts#uniqueNoticeId` suffixes on collision (329–340). `lat.md/invariants.md` and `invariants-notice-dedup.ts#assertNoticeStableIdReemission` reject suffixed twins when summary validation is enabled.
- **Impact.** A second refusal in one day emits `...-2`, which the stable-id re-emission check would flag; the notice stream is polluted by repeated attempts.
- **Exact fix.** Use a stable id keyed by the event (e.g. `NOTICE-CONTRACTOR-REFUSAL-${service}-${year}-${day}`) and overwrite/keep one, or include the service and reason in the id so distinct events do not collide.
- **Positive regression.** Two refusals for the same service/day leave one notice; two different services leave two distinct stable ids.
- **Negative regression.** A first refusal still emits exactly one notice.

---

<a id="hl-l8"></a>
## HL-L8 (Low) — Observation quote type declares 4 of 9 emitted services

- **Evidence (source-verified).** `observe.ts#Observation.contractor.quotes` declares `spraying`, `combineHarvest`, `till` and `drill` (3289–3328), while `observe-views.ts#buildObservationTail` emits `spraying`, `combineHarvest`, `drill`, `plant`, `till`, `hauling`, `tiling`, `baling`, `trucking` (5736–5807).
- **Impact.** A typed consumer cannot read the hauling quote without a cast, and the type hides five real services.
- **Exact fix.** Type `quotes` as `Partial<Record<ContractorService, ContractorQuoteView>>` or add every emitted service.
- **Positive regression.** `observation.contractor.quotes.hauling` typechecks.
- **Negative regression.** No runtime payload changes.

---

<a id="hl-l9"></a>
## HL-L9 (Low) — Booking invariants do not validate the spec or its arithmetic

- **Evidence (source-verified).** `invariants-extra.ts#assertScheduledItems` for `contractor_booking` (753–775) checks positive integer `amountCents`/`quantity`, a known `productId` and a real `supplierId`. It does not check `dueDay` 1..365, `dueYearIndex`, `effectKind`, `contractorSpec` fields, or that `amountCents === round(ratePerAcreCents × acres)`.
- **Impact.** A malformed or forged booking survives to Night, where settlement can throw or misattribute; a hand-edited save can persist inconsistent economics.
- **Exact fix.** Validate the spec against the item: field id equals `supplierId`, week matches `startDay`, `crewDays = max(1, ceil(acres/10))`, `amountCents = round(rate × acres)`, `1 ≤ dueDay ≤ 365`, known service and `effectKind`.
- **Positive regression.** A booking with a forged `acres`/`amountCents` pair is rejected at the boundary.
- **Negative regression.** A legacy booking without `contractorSpec` still validates.

---

<a id="hl-l10"></a>
## HL-L10 (Low) — Documentation drift in the design graph

- **Evidence (source-verified).** `lat.md/machinery-labor.md:81` says `applyContractorBookings` "posts the bookings", but `contractor-capacity.ts#applyContractorBookings` (503–515) is pure and returns a remaining percentage. Line 85 says the peak is "`6` for till/plant/drill", but `PEAK_WEEK.till` is 5. The doc names `src/farmbench/engine/labour-system.ts` while the file is `labor-system.ts`. The audit prompt describes a "9-week-ahead booking scan"; source has an 8-week surface and scan. The prompt calls the service "Custom grain haul"; the published label is "Custom hauling".
- **Impact.** A maintainer or agent can believe capacity is posted by a pure helper and plan on a horizon that does not exist.
- **Exact fix (documentation only).** Correct the `applyContractorBookings` sentence, the till peak, the filename and the horizon wording (or extend the code if 9 weeks is intended); align the service display name or the prompt.
- **Positive regression.** A doc check confirms `applyContractorBookings` is pure and the horizon is 8 weeks.
- **Negative regression.** No source behaviour changes.

---

## Ranking rationale

- **No Critical** is claimed: no money-minting path was found, and no harness crash is reachable inside the first 365-day season from this service. The dispatcher rejects the duplicate-notice state as `VALIDATION_ERROR` rather than a harness fault.
- The **High** findings kill an advertised capability (physical pool), block a lawful recovery path with real money at stake (cancel), or actively mislead the agent into paying for nothing (capacity-shortfall hint).
- The **Medium** findings misstate or fail to conserve capacity, or hide economics/state the agent needs to decide.
- The **Low** findings are schema, helper, readout and documentation drift with no live settlement error.

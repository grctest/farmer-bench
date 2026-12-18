# Findings and fixes - custom planting (`plant`)

Basis: seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed. Severity rubric: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Counts: **2 Critical, 3 High, 7 Medium, 8 Low** (20 findings: CP-01..CP-20).

---

## CP-01 - Custom planting cannot substitute for an owned planter (Critical)

**Evidence (source-verified).** `plant_field` always calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })` (`src/farmbench/tools/registry-work-order-planting.ts:1661-1663`). With no machine/operator supplied, `activateCropWorkOrderCore` delegates to `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2656-2686`), which binds only `state.machinery.machines` and owner/employed hands (`src/farmbench/tools/registry-work-order-zones.ts:274-526`). No branch reads a contractor booking. With no capable planter the order is queued for capacity (`registry-work-order-zones.ts:496-513`) or refused `NO_CAPABLE_EQUIPMENT` (515-525). The booking then defers three times and is forfeited (`src/farmbench/engine/coop-system.ts:1094-1134`), 25% + -3 standing.

**Fix.** In `createPlantingWorkOrder` (`registry-work-order-planting.ts`), when `bookingGate.bookingId` is non-empty, bind the booking instead of owned kit: add a `bindContractorPlantOrder` helper (in `registry-work-order-zones.ts` or the planting registry) that resolves the live booking, re-checks field/window, reserves its crew-days, and sets `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'` on the order (or marks it `reserved`) without reading `state.machinery`. `activateOperationWorkOrder`/`machineCapabilityVerdict` must accept that contractor sentinel for a plant order carrying a booking id, or the activation call must be bypassed for it. Seed inventory, soil-temperature/frost, trafficability and rotation gates stay exactly where they are.

**Positive regression.** With `planter_8row` sold, seed in inventory, soil above the crop gate, and a live booking inside its window, `plant_field { bookingId }` returns OK/reserved, the order completes, the stand exists with persisted population/quality, and Night posts the locked contractor cost exactly once.

**Negative regression.** `plant_field { bookingId }` with an unknown id, a booking for another field, a `spraying` booking, or a day outside `[dueDay, endDay]` is refused (`UNKNOWN_BOOKING`/`BOOKING_WINDOW_CLOSED`) and creates no order, stand or ledger posting.

---

## CP-02 - The contractor fee is additive to the farm's own planter and crew (High)

**Evidence (source-verified).** When the farm owns a planter, the plant order binds that planter and operator and the scheduler posts fuel/wear/wages. Night then charges the full locked contractor cost as well: the plant settlement branch deliberately applies no field effect (`coop-system.ts:1027-1033`) and the ledger posting is unconditional (`1414-1454`). One planting is paid for twice, and the contractor crew does no work.

**Fix.** Make the two paths exclusive in the settlement: in `settleDueContractorBookings` (`coop-system.ts`), settle a plant booking only when the bound order executed as contractor (`order.machineId === 'CONTRACTOR'`); if the plant was executed by owned kit, cancel the booking penalty-free (remove the item, no ledger, no standing move) or refuse the booking at hire time when the farm already owns a capable planter. Alternatively, if the service is only meant to broker capacity, remove `plant`/`drill` from `CONTRACTOR_SERVICE_IDS`, `BASE_POOL_CREW_DAYS` and the enabling map so the service is not advertised.

**Positive regression.** Owned planter plus plant booking: either the contractor order runs without consuming owned planter capacity and only the contractor cost posts, or the booking is cancelled at zero cost; NAV falls by at most one of the two costs.

**Negative regression.** A booking whose bound plant order never ran (no stand) still forfeits 25% and never posts the full cost.

---

## CP-03 - The written seven-day window is forfeited after three days (High)

**Evidence (source-verified).** A booking's default window is `endDay = min(365, startDay + 7)` (`hire-contractor.ts:420-437`), and `plant_field` accepts the booking across `[dueDay, endDay]` (`registry-work-order-planting.ts:300-315`). But `deferAwaitingEnablement` forfeits after 3 deferrals (`coop-system.ts:1094-1134`), so a plant order created on day start+4 - inside the written term - finds the booking already forfeited. Weather pauses or a slow/queued planter make this reachable.

**Fix.** In `deferAwaitingEnablement` (`coop-system.ts`), defer until the written `contractorSpec.endDay` (keeping the 7-day stale bound) rather than a count of 3, or shorten the default `endDay` in `hire-contractor.ts:420-437` to `startDay + 3` so the advertised term equals the enforceable term. Keep the 3-deferral cap only for the cash-shortage branch if desired.

**Positive regression.** Book on day 10 with `endDay` 17, create the plant order day 14, complete day 15: the booking settles honoured on the Night of day 15.

**Negative regression.** No plant application by day 18: exactly one 25% forfeiture notice and -3 standing.

---

## CP-04 - Booking ids are not year/instance unique, so repeat bookings collide (Critical)

**Evidence (source-verified).** `bookingPrefix = CONTRACTOR-${service}-${startDay}-` and the sequence restarts at 1 once the old booking is gone (`hire-contractor.ts:615-621`). Consequences: `contractorBookingForPlanting` refuses a new booking with `BOOKING_ALREADY_USED` because a historical plant order carries the same `bookingId` (`registry-work-order-planting.ts:287-299`); `boundPlantApplication` can match that historical order and charge the new booking as honoured without new planting (`coop-system.ts:957-973`); `settleDueContractorBookings` skips settlement forever if a same-id settlement notice exists (`1154-1155`); and a second forfeiture appends a duplicate `NOTICE-CONTRACTOR-FORFEIT-<id>` (`796`), which violates the unique-notice invariant (`src/farmbench/engine/state/invariants.ts:1394-1397`) and can abort a tick as a harness fault.

**Fix.** Allocate booking ids from a persisted high-water sequence including the crop year, e.g. `CONTRACTOR-${yearIndex}-${service}-${startDay}-${seq}` using `nextSequenceNumber` over all historical contractor ids (or a new `contractorBookingSequence` on state). Match enabling orders on `bookingId` **and** the booking's `dueYearIndex` in `boundPlantApplication`/`contractorBookingForPlanting`. Derive notices from the same unique id.

**Positive regression.** Book, cancel, then rebook the same service/week: the ids differ, `plant_field` accepts the new one, Night posts once, and one settlement notice exists.

**Negative regression.** A completed plant order from a prior booking cannot satisfy a new booking (no cost without a new stand), and two forfeitures never share a notice id.

---

## CP-05 - Immediate contractor hires never persist crew-day drawdown (High, shared model)

**Evidence (source-verified).** The immediate branch of `hire_contractor` (`hire-contractor.ts:714-1316`) posts the job and a completed work order but appends no `contractor_booking`. `bookedCrewDaysForWeek` reads only `contractor_booking` items (`hire-contractor.ts:113-140`), so repeated immediate hires in one week each see the full pool. Not reachable for `plant` (immediate plant is rejected at 261-284), but it is the shared contractor model and is the remaining High caveat in the current implementation notes.

**Fix.** Persist immediate-hire capacity use - a same-week `contractor_booking` consumed on completion, or a `contractorCapacityUse` map merged into `bookedCrewDaysForWeek` - in `hire-contractor.ts` and the shared reader.

**Positive regression.** Two immediate `till` hires in one week: the second quote reflects the first drawdown (higher rate or `CONTRACTOR_UNAVAILABLE` at exhaustion).

**Negative regression.** A rejected immediate hire (insufficient funds, bad field) leaves no drawdown.

---

## CP-06 - Published `nextAvailableWeek`/`availableCrewDays` omit the physical-free cap (Medium)

**Evidence (source-verified).** `nextWeekWithCapacityFor` (`contractor-capacity.ts:254-280`), `nextAvailableWeekForService` (`hire-contractor.ts:172-197`) and `contractorMarketView` (`machinery.ts:472-474`) use the reputation-adjusted percentage directly, while `bookContractor` caps with `contractorAvailableCrewDays` (`contractor-capacity.ts:464-477`). At standing above 50 the hint can name a week that cannot absorb the requested crew-days (source arithmetic: score 100, pool 30, 25 booked → 6 advertised vs 5 bookable).

**Fix.** Replace every `floor((adjusted/100) * poolCrewDays)` hint with `contractorAvailableCrewDays(quote, context)`.

**Positive regression.** A 6-crew-day request at score 100 with 25 booked skips the week and names the next one (or reports 5).

**Negative regression.** At score 50 the published values are unchanged.

---

## CP-07 - The booking observation drifts off its booked week and quotes the raw seeded rate (Medium)

**Evidence (source-verified).** `weekIndex` is recomputed from the mutable `dueDay` (`observe-views.ts:5435`) even though `contractorSpec.weekIndex` is persisted; Night deferrals advance `dueDay` (`coop-system.ts:1110-1114`). `quotedRatePerAcre` is `contractorWeekQuote(...).quotedRateCents` (`observe-views.ts:5478-5486`), the seed-only rate with no standing or drawdown context.

**Fix.** Read `item.contractorSpec?.weekIndex ?? item.weekIndex`, keep `dueDay` as its own field, and publish `quotedRatePerAcre` from the persisted `ratePerAcreCents` (locked) or from `contractorAdjustedRemainingPct` with `contractorContext` (current market), labelled distinctly.

**Positive regression.** After a deferral the row still shows the originally booked week and the locked per-acre rate.

**Negative regression.** A legacy booking without `contractorSpec` falls back to the current computation without throwing.

---

## CP-08 - Crew-day counts disagree across tools and "booked" folds in reputation (Medium)

**Evidence (source-verified).** `get_shared_market` and `get_competitors` count all of a booking's crew-days in its due week (`foundation.ts:976-985`; `advanced-systems.ts:3019-3029`), while the booking gate distributes them across the weeks spanned by `startDay..endDay` (`hire-contractor.ts:113-140`). `contractorMarketView` publishes `bookedCrewDays = round(pool * (1 - adjusted/100))` (`machinery.ts:479-482`), which mixes the standing factor into a field labelled as bookings.

**Fix.** Move `bookedCrewDaysForWeek` into `contractor-capacity.ts` and use it in every readout; publish seeded booked, own booked and standing-adjusted fields separately.

**Positive regression.** A booking spanning two weeks reports the same per-week drawdown in `get_shared_market`, `get_machinery_status`, `get_observation` and the booking gate.

**Negative regression.** With no bookings, every readout equals the seeded quote.

---

## CP-09 - `get_shared_market` cannot query the service it reports by default (Medium)

**Evidence (source-verified).** `sharedMarketReport` defaults `requestedService` to `'drill'` (`foundation.ts:918`) but `PUBLISHED_CONTRACTOR_SERVICES` (`advanced-systems.ts:179-187`) has neither `drill` nor `baling`, so an explicit `service: 'drill'` is refused (`foundation.ts:1238-1253`) while a bare call reports drill weeks.

**Fix.** Add `drill` and `baling` to `PUBLISHED_CONTRACTOR_SERVICES`, or default `sharedMarketReport` to a published id.

**Positive regression.** Bare and explicit `drill` calls return the same quote strip; `baling` can be queried.

**Negative regression.** An unknown service still returns `VALIDATION_ERROR` with `allowedServices`.

---

## CP-10 - A missing capable planter is reported as an actionable queue (Medium)

**Evidence (source-verified).** `bindRunnableCropWorkOrder` queues whenever any machine exists, even when none can perform the operation (`registry-work-order-zones.ts:496-513`), and names `activate_work_order` as the enabling tool. The explicit-id path maps `NO_CAPABLE_EQUIPMENT` to `configure_machine` (`registry-work-orders.ts:2734-2768`), but the auto-bind path never reaches that mapping.

**Fix.** In `bindRunnableCropWorkOrder`, when every candidate machine fails `machineCapabilityVerdict` for the order, return `NO_CAPABLE_EQUIPMENT` with `enablingTool: 'configure_machine'` (or `buy_machine` when no planter exists) and do not queue. Queue only when a capable machine exists but is busy.

**Positive regression.** Fleet with tractors but no planter: `plant_field` returns `NO_CAPABLE_EQUIPMENT` + `configure_machine`/`buy_machine` and leaves no queued order.

**Negative regression.** Capable planter busy: still `QUEUED` + `activate_work_order`.

---

## CP-11 - The week-6 demand peak precedes the corn optimum (Medium)

**Evidence (source-verified).** `PEAK_WEEK.plant = 6` is run days 43-49 (Jan DOY 102-108), while the calibrated corn optimum is Jan DOY 110-125 (run weeks 7-9), corn_early 105-125, soybean 140-156 (weeks 11-13) and spring grain 91-115 (`contractor-capacity.ts:94-104`; `timing-curves.ts:309-384`; March-1 calendar).

**Fix.** Recalibrate `PEAK_WEEK.plant` toward the corn optimum (about week 8), or model per-crop peaks instead of one service peak.

**Positive regression.** Booked share at the corn optimum week is at least the week-6 share.

**Negative regression.** Spring-grain and soybean windows still price without a zero-capacity cliff.

---

## CP-12 - Cold-soil refusal names itself and there is no joint capacity+soil view (Low)

**Evidence (source-verified).** `COLD_SEEDBED_ZERO_YIELD` returns `enablingTool: 'plant_field'` (`registry-work-order-planting.ts:1451-1464`), and the contractor scan is capacity-only (`contractor-capacity.ts:323-436`).

**Fix.** Return `enablingTool: 'advance_one_day'` with a `waitForSoilTempC` field; add `soilTemperatureC`/`minSoilTempC` to the plant quote row in `contractorMarketView`.

**Positive regression.** The cold refusal names `advance_one_day` and the quote row shows the soil gate.

**Negative regression.** Warm-soil planting output is unchanged.

---

## CP-13 - The public cancellation helper prices per crew-day, not per acre (Medium)

**Evidence (source-verified).** `cancellationPenaltyCents(rateCents, crewDays) = round(rateCents*crewDays*0.25)` (`contractor-capacity.ts:480-491`) while the locked cost is `rateCents * acres`; a 40-acre field has 4 crew-days, so the helper returns 10% of the real penalty. The alias is publicly exported (`src/farmbench/public/engine-operations.ts:32`). Live paths use `cancellationPenaltyFromCostCents` correctly.

**Fix.** Redefine the helper over the locked cost (`cancellationPenaltyCents(lockedCostCents)`), keep the 25% formula inside `cancellationPenaltyFromCostCents`, and update the public alias and API manifest.

**Positive regression.** `cancellationPenaltyCents(128000) === 32000`.

**Negative regression.** Negative/NaN cost throws a `RangeError`.

---

## CP-14 - The declared `Observation` type omits emitted quote rows (Low)

**Evidence (source-verified).** `observe.ts:3289-3328` declares only spraying/combineHarvest/till/drill while `observe-views.ts:5736-5808` emits plant, hauling, tiling, baling and trucking too.

**Fix.** Extend the `Observation.contractor.quotes` type in `src/farmbench/engine/observe.ts` to cover every emitted service (or type it as a bounded record).

**Positive regression.** A consumer reading `quotes.plant` typechecks.

**Negative regression.** Absent optional quotes still typecheck.

---

## CP-15 - A fully booked week publishes a zero-cent quote (Low)

**Evidence (source-verified).** `contractorWeekQuote` sets `quotedRateCents: 0` when remaining is 0 (`contractor-capacity.ts:350-354`); `publishedRatePerAcreCents` does the same (`machinery.ts:436-438`). Zero reads as "free" rather than "unavailable".

**Fix.** Publish `quotedRateCents: null` (or omit it) plus `available: false` when remaining is 0.

**Positive regression.** A fully booked week reads unavailable, not free.

**Negative regression.** Positive remaining keeps the current number.

---

## CP-16 - `contractorSpec.startDay` is undeclared and booking invariants are thin (Low)

**Evidence (source-verified).** The handler writes `startDay` into `contractorSpec` (`hire-contractor.ts:661`) and readers use it (`bookedCrewDaysForWeek` 129, overlap check 453), but the interface does not declare it (`record-state.ts:92-106`). `assertScheduledItems` validates only amount, quantity, service and field (`invariants-extra.ts:753-775`) - not `dueDay` 1..365, `dueYearIndex`, or spec consistency.

**Fix.** Declare `startDay?: number` in `ScheduledItemState.contractorSpec`; in `assertScheduledItems` validate `dueDay`/`dueYearIndex`, known service, spec field existence, `startDay <= endDay`, positive crew-days and a positive rate.

**Positive regression.** A booking with `startDay: 0` or a spec naming an unknown field is rejected at the invariant gate.

**Negative regression.** A valid booking passes unchanged.

---

## CP-17 - The booking horizon is 8 weeks, not 9, and the schema hides optional booking args (Low)

**Evidence (source-verified).** All scans are 8 weeks (`contractor-capacity.ts:420-429`; `hire-contractor.ts:172-197, 503-538`); no 9-week array exists in the tree. `bookOnly`, `boundaryId`, `grade` and `cancellationPct` are handler reads but absent from `fallbackArgKeysFor('hire_contractor')`/`REQUIRED_TOOL_ARGS` (`input-schema-fallbacks.ts:1377-1397`; `registry.ts:516-519`).

**Fix.** Either extend the horizon to 9 weeks (offsets 0..8) or correct the published 9-week claim to 8; add the four keys to `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS.hire_contractor`.

**Positive regression.** A booking at `currentWeek + 8` is accepted (if extended), and `bookOnly`/`boundaryId`/`grade`/`cancellationPct` round-trip through the provider schema.

**Negative regression.** `currentWeek + 9` remains refused with `CONTRACTOR_UNAVAILABLE`.

---

## CP-18 - `contractorRate` throws a bare `RangeError` at zero capacity (Low)

**Evidence (source-verified).** `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` when remaining ≤ 0 (`commercial-helpers.ts:20-22`); `classifyToolError` would treat that unexpected throw as `HARNESS_ERROR`, not a domain rejection with a rebooking path. Every live caller guards remaining > 0, so it is currently unreachable.

**Fix.** Return a typed `FarmBenchError`/domain code with a `nextAvailableWeek` hint, or document and enforce the precondition at the type level.

**Positive regression.** `contractorRate(3200, 0)` yields a domain rejection with a next-week hint instead of a harness fault.

**Negative regression.** `contractorRate(3200, 100) === 3200`.

---

## CP-19 - The overlap guard compares day-of-year across booking years (Low)

**Evidence (source-verified).** `hire-contractor.ts:438-469` compares `startDay`/`endDay` with no `dueYearIndex`, so a next-year booking can be refused as overlapping a this-year booking with the same days.

**Fix.** Compare absolute ordinals `dueYearIndex*365 + day`.

**Positive regression.** A next-year day-100 booking coexists with this-year day-100.

**Negative regression.** Same-year overlapping windows are still refused.

---

## CP-20 - Contractor settlement notices are not deduplicated by stable event key (Low)

**Evidence (source-verified).** Settlement uses `NOTICE-CONTRACTOR-BOOKING-${item.id}` as both the once-guard and the notice id (`coop-system.ts:1154-1155, 1441`); forfeiture uses an unguarded `NOTICE-CONTRACTOR-FORFEIT-${item.id}` (`796`). With unique booking ids this is fine; with reused ids it is the mechanism behind CP-04.

**Fix.** Fold into CP-04 (year-scoped ids); additionally pass `stableNoticeId`-derived ids where an event can re-emit.

**Positive regression.** A replay of the same Night cannot add a second settlement notice.

**Negative regression.** A distinct booking still gets its own notice.

---

## Ranked summary

| Rank | IDs |
|---|---|
| Critical | CP-01, CP-04 |
| High | CP-02, CP-03, CP-05 |
| Medium | CP-06, CP-07, CP-08, CP-09, CP-10, CP-11, CP-13 |
| Low | CP-12, CP-14, CP-15, CP-16, CP-17, CP-18, CP-19, CP-20 |

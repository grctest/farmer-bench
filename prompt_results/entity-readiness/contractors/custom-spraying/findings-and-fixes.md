# Findings and fixes - `spraying`

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed. Every finding below is `source-verified` unless stated; no runtime probe was authorized.

## Summary

| ID | Severity | Title |
|---|---|---|
| CSP-01 | Critical | A booked spraying hire supplies no machine or crew; the contractor never sprays |
| CSP-02 | High | Immediate contractor spray bypasses `spray_field` activation gates |
| CSP-03 | High | Immediate hire never draws down the crew-day pool |
| CSP-04 | High | Cancelling after the bound spray pays only 25% of the locked cost |
| CSP-05 | High | The written window is settled at its start day, not its end day |
| CSP-06 | Medium | `spray_field` accepts an unvalidated `bookingId` |
| CSP-07 | Medium | Reputation changes the quoted rate, not only capacity |
| CSP-08 | Medium | Market views misreport booked and available crew-days |
| CSP-09 | Medium | Label policy is strict by default and `strict:false` is ignored |
| CSP-10 | Medium | No spraying-specific booking alert or next-enabling hint |
| CSP-11 | Medium | A past `startDay` silently books next year; next-year bookings do not draw down |
| CSP-12 | Low | Eight-week surface/horizon versus the documented nine-week scan |
| CSP-13 | Low | Exhausted weeks publish a 0¢/acre quote and the 2.5× ceiling is unreachable |
| CSP-14 | Low | Duplicate contractor service tables |
| CSP-15 | Low | `contractorSpec.startDay` is written but untyped and the spec is unvalidated |
| CSP-16 | Low | External-labour policy has no producer |
| CSP-17 | Low | `state.contractorCapacityPct` is read but never written |

Counts: Critical 1, High 4, Medium 6, Low 6 (17 total).

---

## CSP-01 - A booked spraying hire supplies no machine or crew; the contractor never sprays (Critical)

**Evidence.** The booked branch of `hireContractorToolEntry` persists only a `contractor_booking` scheduled item (`src/farmbench/tools/registry/machinery/hire-contractor.ts:379-713`, item at `:641-673`). Night requires a completed `spray_field` order bound by field and `bookingId` (`src/farmbench/engine/coop-system.ts:944-955`), and the spraying field effect is deliberately a no-op because "the bound spray_field work order already applied the gated application" (`coop-system.ts:1021-1026`). That spray order is dispatched with the farm's own machines and operators: `bindRunnableCropWorkOrder` draws only from `state.machinery.machines` and owner/employed workers (`src/farmbench/tools/registry-work-order-zones.ts:274-307`), and dispatch crew slots are the farm's own (`src/farmbench/engine/scheduler/index.ts:716`). No contractor machine or crew exists in state. The canonical opening happens to own `sprayer_pull_60ft` (`src/farmbench/catalog/data/equipment.json` `starting_fleet`), so the loop can complete with the farm's rig while paying the contractor; the prompt's rigless persona cannot complete it at all and is forfeited at the booking's due Night (`coop-system.ts:1360-1372`).

**Why it matters.** This is the core loop of the entity: a custom hire is supposed to bring the rig and crew. As implemented the booking is an accounting shell. A farm with a sprayer pays twice (contractor fee plus its own fuel/wear/operator hours); a farm without one pays a 25% penalty for nothing. The design doc's promise that booked crew-days are "consumed" by the scheduler (`lat.md/machinery-labor.md` -> `scheduler#Capacity`) has no implementation.

**Fix.** Make the booked crew a schedulable resource. Exact seams: in `src/farmbench/engine/scheduler/index.ts`, add active `contractor_booking` crew-days to `bookingCrewSlots`/`availableSlotsFor`; in `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, when an order carries `effectData.bookingId` for a matching spraying booking, allow `operatorId: 'CONTRACTOR'` (the scheduler already exempts `'CONTRACTOR'` from worker-hour recording at `scheduler/index.ts:1569`) and a contractor-owned machine identity instead of an owned machine; alternatively, in `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect`, perform the gated spray at settlement for the booking's product/rate (persisted in the booking spec) and refuse bookings that carry no product. Also make `boundSprayApplication` reject a booking already consumed by another order.

**Positive regression.** With an active spraying booking, no owned sprayer, a crop-protection product in inventory and a `bookingId`, `spray_field` activates with operator `CONTRACTOR`, completes through the label gates, applies to exactly that field, and the Night settles the locked cost once with no forfeiture.

**Negative regression.** Without a booking, a rigless `spray_field` stays queued and can never synthesize a `CONTRACTOR` operator; a booking for field A cannot bind a spray on field B; a second order citing the same booking is refused.

---

## CSP-02 - Immediate contractor spray bypasses `spray_field` activation gates (High)

**Evidence.** `hire_contractor service:spraying` with a `productId` and rate builds a synthetic complete order with `machineId/operatorId: 'CONTRACTOR'` (`hire-contractor.ts:1140-1161`) and calls `applySprayWorkOrder` directly (`:1162-1168`). Before that it runs only `checkStandardSprayBlocks` and `applySprayLabelChecks` with `operatorId: ''` (`:1094-1139`) plus `sprayPPEStocked` (`:1120`). It never calls `closedWindowBlock`, `sprayDriftDecision`, `sprayThresholdBlock`, `duplicateSprayForField`, `labelRateExceeded`, `changeoverReason`, tank-mix/setup validation, `createOperationWorkOrder` or `activateOperationWorkOrder` (verified absent by search of the file, against `src/farmbench/tools/registry/field-work.ts:382-464`). Certification, specialty and standing-duty gates live only in activation (`src/farmbench/tools/registry-work-order-activation.ts:317-451`), and `applicatorCertified` is true when the operator id is empty (`src/farmbench/tools/work-order-label-checks.ts:118-121`).

**Correction to the inherited caveat.** PHI/REI/buffer/plant-back are in fact evaluated here, because `checkStandardSprayBlocks` scans every label reason (`src/farmbench/engine/application-constraints.ts:1481-1558`) and the effective default policy is strict (`work-order-label-checks.ts:311-322, 484-500`). The genuinely bypassed classes are certification/specialty, sprayer hygiene changeover, calibration-driven over-application, work-window closure, neighbour drift decision at booking, scouting/resistance threshold, duplicate-pass guard, and setup/tank-mix validation.

**Why it matters.** The only path where contractor equipment actually sprays is also the least gated. An uncertified `CONTRACTOR` operator can apply a restricted-use product, an unregistered machine bypasses changeover, and the pass ignores the work window and drift hold.

**Fix.** In `hire-contractor.ts`, replace the direct `applySprayWorkOrder` call for `service === 'spraying'` with the `createSprayWorkOrder` + activation path, or always return `ENABLING_TOOL_REQUIRED` naming `spray_field` for immediate spraying as the documented contract requires. If a contractor operator is kept, give it a real qualification record and run `operatorQualifiedForOperation`, `changeoverReason`, `closedWindowBlock`, `sprayThresholdBlock`, `duplicateSprayForField` and `labelRateExceeded` before any chemistry is consumed.

**Positive regression.** Immediate spraying by an uncertified operator or an unclean sprayer is refused with the same codes as `spray_field` (`RUP_UNCERTIFIED`, `UNCLEANED_CHANGEOVER`), and a work-window-closed day refuses with `WORK_WINDOW_CLOSED`.

**Negative regression.** A fully gated contractor spray still applies once, consumes the product once, and settles the contractor fee once; the productless call still returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'`.

---

## CSP-03 - Immediate hire never draws down the crew-day pool (High)

**Evidence.** The immediate branch returns state with a new work order, ledger and reputation but appends nothing to `state.scheduled` (`hire-contractor.ts:1261-1316`). All capacity drawdown reads `state.scheduled` (`bookedCrewDaysForWeek`, `:113-140`), and `bookContractor` recomputes the same seeded pool each call (`src/farmbench/engine/contractor-capacity.ts:363-436`). Repeated immediate hires in one week therefore each see the untouched pool.

**Why it matters.** It contradicts the published invariant that the pool is physical and "money cannot buy away" capacity (`lat.md/machinery-labor.md` -> Contractor capacity; `contractor-capacity.ts:1-4`). A farm can hire unlimited same-week passes as long as the first check passes and it has cash.

**Fix.** Persist the drawdown. In `hire-contractor.ts`, on a successful immediate hire append a settled drawdown record (a `contractor_booking` item stamped `settled: true` with `dueDay = clock.day`, or a new `contractorDrawdowns` seam) that `bookedCrewDaysForWeek` reads; `bookContractor` already accepts `bookedCrewDaysForWeek` (`contractor-capacity.ts:379-388`). Do the same for the `custom-job-market.ts` path, which also calls `bookContractor` without persisting capacity (`src/farmbench/engine/custom-job-market.ts:152-168`).

**Positive regression.** In a week with 10 crew-days free, two immediate 10-crew-day hires: the second is refused with `CONTRACTOR_UNAVAILABLE` and `nextAvailableWeek`.

**Negative regression.** After the week rolls over (or the drawdown record settles) the pool is available again, and a booked window still draws exactly its `crewDays` once.

---

## CSP-04 - Cancelling after the bound spray pays only 25% of the locked cost (High)

**Evidence.** `cancel_contractor_booking` checks only that the booking exists and that cash covers the penalty (`src/farmbench/tools/registry/machinery.ts:1992-2035`); `settleBookingForfeiture` charges 25% of `amountCents` and applies -3 standing (`src/farmbench/engine/coop-system.ts:740-816`). Nothing consults `boundSprayApplication` (`coop-system.ts:944-955`) or the observation's `enablingApplied` predicate (`src/farmbench/engine/observe-views.ts:5496-5503`). The spray effect is applied when the work order completes (`src/farmbench/engine/crop-completion.ts:1766-1768`), independent of settlement.

**Why it matters.** Book -> spray -> cancel costs 25% of the locked cost, so the service is 75% off. At the 100-acre peak example in stage 12 that saves about $1,327. The -3 standing is a 2% capacity loss at most, far cheaper than the fee.

**Fix.** In the `cancel_contractor_booking` handler (`machinery.ts`), refuse with `BOOKING_ALREADY_USED` when a completed bound enabling order exists (reuse a shared predicate with `boundSprayApplication`), and optionally refuse once the booking window has begun. If a used booking must be cancellable, settle the full locked cost instead of 25%.

**Positive regression.** After a completed bound spray, cancel returns `BOOKING_ALREADY_USED` and posts nothing; the Night then charges the full locked cost.

**Negative regression.** Cancelling an unused booking still charges exactly 25% and -3 standing; a cash-poor lapse still accrues an accounts-payable penalty.

---

## CSP-05 - The written window is settled at its start day, not its end day (High)

**Evidence.** The booking is stored with `dueDay: startDay` and `contractorSpec.endDay` (`hire-contractor.ts:641-673`). `settleDueContractorBookings` acts as soon as `dueYearIndex*365 + dueDay <= now` (`coop-system.ts:1144-1151`). For spraying, a missing bound application forfeits immediately (`coop-system.ts:1360-1372`); `endDay` is only consulted for the "window missed" expiry (`:1188-1215`). Compare `plant_field`, which refuses a booking id unless `now` is inside `[dueDay, endDay]` (`src/farmbench/tools/registry-work-order-planting.ts:300-315`).

**Why it matters.** The booking is advertised as a week-long window (default `startDay..startDay+7`), but an application on day `startDay+1` through `endDay` is already too late: the booking is forfeited on the first Night. An agent that plans within the documented window loses 25% through no misuse.

**Fix.** Separate window open from settlement due: persist `windowStartDay` and set `dueDay = endDay` (or skip the spraying forfeiture branch until `now >= dueYear*365 + min(365, specEndDay)`, then charge or forfeit on the first Night at/after it). Exact symbols: `contractorSpec.endDay` (`record-state.ts:92-106`), `settleDueContractorBookings` (`coop-system.ts:1138-1457`), booking stamping (`hire-contractor.ts:641-673`).

**Positive regression.** A bound spray completed on `startDay+2` of the default window (`startDay..startDay+7`) settles the booking at the locked cost.

**Negative regression.** A spray never performed by `endDay` still forfeits 25% with -3 standing, and the deferred/window-missed notices still fire.

---

## CSP-06 - `spray_field` accepts an unvalidated `bookingId` (Medium)

**Evidence.** `createSprayWorkOrder` copies any supplied `bookingId` into `effectData` (`src/farmbench/tools/registry-work-orders.ts:2285-2287`). No lookup, field check, reuse check or window check exists. The planting path by contrast validates existence, service, field, reuse, window and written terms (`src/farmbench/tools/registry-work-order-planting.ts:243-337`).

**Why it matters.** A typo or a booking id from another field silently dooms the booking: the spray applies, then Night finds no bound order and forfeits 25%. Conversely, a reused or out-of-window booking id is honoured, because `boundSprayApplication` checks only status, field and id.

**Fix.** Add a `contractorBookingForSpray` helper mirroring `contractorBookingForPlanting` and call it from `createSprayWorkOrder`: require a real `spraying` booking, matching field, no existing spray order with that id, and `now` inside the window; return `UNKNOWN_BOOKING`, `BOOKING_ALREADY_USED`, `BOOKING_WINDOW_CLOSED` or `BOOKING_TERM_MISMATCH`.

**Positive regression.** A spray with a typo'd booking id is refused at creation with `UNKNOWN_BOOKING` and the booking remains untouched.

**Negative regression.** A valid in-window booking id still binds and settles once; an already-used booking id is refused.

---

## CSP-07 - Reputation changes the quoted rate, not only capacity (Medium)

**Evidence.** `bookContractor` computes `remainingCapacityPct = contractorAdjustedRemainingPct(quote, context)` and then prices from it (`src/farmbench/engine/contractor-capacity.ts:389-405`). `contractorAdjustedRemainingPct` multiplies by the standing factor (`:445-458, 535-547`). The same pattern appears in `tilingRatePerAcre` (`hire-contractor.ts:155-170`) and `contractorMarketView` (`src/farmbench/tools/registry/machinery.ts:463-471`). The prompt and `lat.md/machinery-labor.md` describe standing as priority/allocation only, and `contractorAllocationFactor`'s own doc says "one number the UI can show" (`contractor-capacity.ts:517-527`).

**Why it matters.** Standing is supposed to buy queue priority, not a discount. Here a score-100 farm pays less per acre than a score-50 farm for the same physical week, and a score-0 farm pays more - a hidden economic effect of a relationship score.

**Fix.** In `bookContractor`, compute `rateCents` from the physical remaining percentage (`contractorRemainingCapacityPct(quote.poolCrewDays, quote.bookedCrewDays + farmBookedCrewDays)`) and apply `reputationAdjustedContractorCapacityPct` only to availability (`contractorAvailableCrewDays`). Do the same in `tilingRatePerAcre` and `contractorMarketView`.

**Positive regression.** Scores 0 and 100 produce the same per-acre quote for the same week; only `availableCrewDays` differs (capped at physical free).

**Negative regression.** A score-100 farm still cannot book more than the physical free crew-days, and a score-0 farm can still book when the pool is free.

---

## CSP-08 - Market views misreport booked and available crew-days (Medium)

**Evidence.** In `contractorMarketView` (`machinery.ts:472-484`), `availableCrewDays = floor(adjusted/100 * pool)` omits the physical-free cap used by `contractorAvailableCrewDays` (`contractor-capacity.ts:464-477`), and `bookedCrewDays = round(pool * (1 - adjusted/100))` is derived from the standing-adjusted remaining rather than the seeded NPC share (`quote.bookedCrewDays`, published separately as `seededBookedCrewDays`). With a 40-crew-day pool at 50% NPC-booked and score 100, the view reports 16 booked and 24 crew-days available, while the truth is 20 booked and 20 physically free. `nextAvailableWeek` is just the first week with >= 1 available crew-day (`machinery.ts:490-495`) rather than `nextWeekWithCapacityFor` for a real request.

**Why it matters.** An agent planning a peak-week booking trusts these numbers and then gets `CONTRACTOR_UNAVAILABLE`. It also misattributes NPC demand to the farm's own standing.

**Fix.** In `contractorMarketView`: publish `bookedCrewDays: quote.bookedCrewDays + farmBookedCrewDays`, `remainingCapacityPct: contractorRemainingCapacityPct(...)` (or label the adjusted value), `availableCrewDays: contractorAvailableCrewDays(quote, context)`, and `nextAvailableWeek: nextWeekWithCapacityFor(weeks, 0, requestedCrewDays)`.

**Positive regression.** At score 100 with a fully booked NPC pool, the view reports the full booked share and zero available crew-days, consistent with a refused booking.

**Negative regression.** At score 50 with no farm bookings the view is numerically unchanged from today.

---

## CSP-09 - Label policy is strict by default and `strict:false` is ignored (Medium)

**Evidence.** `strictLabelPolicy` returns `true` when neither `legal.labelPolicy` nor `state.runConfig.labelPolicy` is configured, and no writer sets either (`src/farmbench/tools/work-order-label-checks.ts:311-322`; `labelPolicy` appears nowhere else in `src/`). `checkZoneSprayBlocks` computes `strict = strictLabelPolicy(...) || legal?.strict === true` (`:433-434`), so a caller's `strict:false` cannot relax it. The `spray_field` description says standard is the default and `strict` opts into hard blocks (`src/farmbench/tools/registry/field-work.ts:374-375`), and `sprayLabelPolicy()` defaults to `standard` (`src/farmbench/engine/application-constraints.ts:186-201`).

**Why it matters.** An agent that expects a priced pollinator/rate/wind violation instead gets a hard `LABEL_VIOLATION`, and its explicit `strict:false` is silently discarded (not echoed). The observation's `strict: true` readout (`src/farmbench/engine/observe.ts:452`) actually matches the code, so the documentation and the policy helper are the inconsistent side - but the agent-facing description is the one that decides behavior expectations.

**Fix.** In `strictLabelPolicy`, honour an explicit `legal.strict === false` and default to `'standard'` unless `runConfig.labelPolicy === 'strict'`; or, if strict is intended, change the description and `sprayLabelPolicy()` default to strict and echo the ignored `strict` argument in `ignoredArgs`.

**Positive regression.** `spray_field {strict:false}` books with a priced pollinator/rate violation instead of `LABEL_VIOLATION`, and `sprayLabelPolicy()` reports the same mode the gate applies.

**Negative regression.** `strict:true` still blocks the strict-only reasons, and the legal-mirror reasons (PHI/REI/plant-back/buffer/unlabeled) block in both modes.

---

## CSP-10 - No spraying-specific booking alert or next-enabling hint (Medium)

**Evidence.** `tillBookingAlerts` covers till (`observe-alerts.ts:2898-2919`), `contractorBookingAlerts` covers baling and plant/drill (`:2922-2976`), and `scheduledDeadline` attaches `enablingTool: 'plant_field'` only for plant/drill (`:546-572`). A spraying booking gets no alert and no enabling tool on its deadline; in the contractor view `nextEnablingTool` is null for spraying (`observe-views.ts:5439-5453`).

**Why it matters.** The correct next action - run `spray_field` with this booking id before the due Night - is not disclosed anywhere except the generic `quotes.spraying.nextAction`. An agent that doesn't infer it loses 25%.

**Fix.** Add a spraying branch to `contractorBookingAlerts` and `scheduledDeadline` naming `spray_field`, the booking id, field, window and penalty (mirroring the plant branch), and set `nextEnablingTool: 'spray_field'` for spraying bookings in `observe-views.ts`.

**Positive regression.** A spraying booking three days before its window emits exactly one alert naming `spray_field` and `cancel_contractor_booking` with the penalty.

**Negative regression.** A booking with `enablingApplied: true` emits no alert, and no other service's alert changes.

---

## CSP-11 - A past `startDay` silently books next year; next-year bookings do not draw down (Medium)

**Evidence.** `bookingYearIndex = startDay < clock.day ? yearIndex + 1 : yearIndex` (`hire-contractor.ts:496-500`), with no refusal of a past day. `bookedCrewDaysForWeek` filters `(item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex` (`:118-124`), so when booking a next-year week from the current year, all existing next-year bookings are excluded from the drawdown. Committed test CS-08 pins the year-scoping of the *readout* (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:366-381`).

**Why it matters.** Two next-year bookings in the same week both see an empty pool and can overbook it. A past `startDay` also silently means next year instead of a validation error.

**Fix.** Reject `startDay < state.clock.day` unless an explicit `targetYearIndex` is supplied, and thread `bookingYearIndex` into `bookedCrewDaysForWeek` so the pool draw is computed for the year being booked.

**Positive regression.** Two next-year bookings in the same week: the second sees the first's crew-days and is refused when the pool is exhausted.

**Negative regression.** A current-year booking still suppresses only the current-year week, as CS-08 expects.

---

## CSP-12 - Eight-week surface/horizon versus the documented nine-week scan (Low)

**Evidence.** Quotes are 8 weeks (`machinery.ts:659, 1958`; committed pin `tests/contractor-quote.test.ts:47-79`), `bookContractor` scans 8 candidate weeks (`contractor-capacity.ts:420-429`), and `nextAvailableWeekForService` scans 8 (`hire-contractor.ts:180-196`). The audit prompt's persona describes a nine-week-ahead scan.

**Fix.** Either document eight weeks everywhere (drop the nine-week wording) or extend `contractorMarketView`, `bookContractor` and `nextAvailableWeekForService` to nine and update the committed test.

**Positive regression.** The published quote horizon, the booking horizon and the documentation state one number.

**Negative regression.** A booking one week past the horizon is still refused with the same `CONTRACTOR_UNAVAILABLE` reason and `horizonEndWeek`.

---

## CSP-13 - Exhausted weeks publish a 0¢/acre quote and the 2.5× ceiling is unreachable (Low)

**Evidence.** `quotedRateCents` is 0 when `remainingCapacityPct === 0` (`contractor-capacity.ts:350-353`; `machinery.ts:436-438`). `contractorRate` can reach the 2.5× cap only at a vanishing positive remaining share, and at exactly 100% booked the published quote is 0 instead (`commercial-helpers.ts:16-29`).

**Fix.** Publish `quotedRateCents: null` (or the cap) with `capacityExhausted: true` when remaining is 0, and document the terminal value.

**Positive regression.** A fully booked week reports `capacityExhausted` and no price; an agent cannot read 0 as free.

**Negative regression.** Any week with remaining > 0 keeps the same quote.

---

## CSP-14 - Duplicate contractor service tables (Low)

**Evidence.** `CONTRACTOR_SERVICE_LABELS` exists in both `contractor-capacity.ts:40-52` and `machinery.ts:415-425`, and `machinery.ts:401-411` defines a local `CONTRACTOR_SERVICES` duplicating `CONTRACTOR_SERVICE_IDS` (`contractor-capacity.ts:27-37`).

**Fix.** Delete the local copies in `machinery.ts` and import the published `CONTRACTOR_SERVICE_IDS` and `CONTRACTOR_SERVICE_LABELS`.

**Positive regression.** Adding a service updates one table and both readouts.

**Negative regression.** The market view still publishes all nine services with identical labels.

---

## CSP-15 - `contractorSpec.startDay` is written but untyped and the spec is unvalidated (Low)

**Evidence.** `hire-contractor.ts:655-672` writes `startDay` into `contractorSpec`, but the declared type (`src/farmbench/engine/state/record-state.ts:92-106`) has no `startDay`, and `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts:755-773`) validates only the service, field, amount and quantity - not the spec's week/acres/rate/endDay consistency.

**Fix.** Add `startDay` to the declared `contractorSpec` type and validate the spec in `assertScheduledItems` (service matches `productId`, field matches `supplierId`, `weekIndex` matches `startDay`, positive acres/crewDays/rate, `endDay >= startDay`).

**Positive regression.** A booking with an inconsistent spec fails the invariant instead of persisting.

**Negative regression.** A valid booking round-trips unchanged.

---

## CSP-16 - External-labour policy has no producer (Low)

**Evidence.** `externalLaborAllowed` reads `state.runConfig?.allowExternalLabor !== false` (`src/farmbench/engine/labour-management.ts:141-150`), but no run-config resolver, CLI flag or scenario writer sets it (searched `src/`). The gate itself is correct in `availableToolsForState` (`registry.ts:1071-1073`) and the dispatcher (`dispatcher.ts:1194-1207`); `cancel_contractor_booking` is dispatch-gated (`tool-codes.ts:94-100`) but not hidden from the provider list.

**Fix.** Add `allowExternalLabor` to run-config resolution (scenario/run config or a CLI flag) and hide `cancel_contractor_booking` consistently when false, or remove the seam if it is test-only.

**Positive regression.** A run created with external labour disabled omits both tools from `availableToolsForState` and rejects direct calls with `EXTERNAL_LABOR_DISABLED`.

**Negative regression.** The default run is unchanged (both tools available).

---

## CSP-17 - `state.contractorCapacityPct` is read but never written (Low)

**Evidence.** `replacementPoolCrewDays` reads `state.contractorCapacityPct` (`src/farmbench/engine/shop.ts:727-737`), and no writer exists for the core field (searched `src/`); it is always undefined, so downtime cover quotes the 100% combine pool. The field is validated 0..100 when present (`src/farmbench/engine/state/invariants-advanced-systems.ts:234-239`).

**Fix.** Either write it from the contractor market at Night, or remove the field and have `replacementPoolCrewDays` take the relevant service and read `contractorWeekQuote(...)` directly.

**Positive regression.** Downtime cover for a sprayer quotes the spraying pool, not the combine pool.

**Negative regression.** A farm with no bookings sees the same default quote.

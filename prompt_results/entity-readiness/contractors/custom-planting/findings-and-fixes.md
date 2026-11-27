# Findings and fixes — `plant` custom-hire service

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money/stand mint. **High** = advertised capability dead, materially misleading, economically exploitable, major compliance gap. **Medium** = partial mechanic, hidden state or material agent friction. **Low** = localized schema/document/helper drift.

Every finding is `source-verified`; **runtime was not re-probed** (no dispatcher probe, no `bun test`, no live provider). Counts: **Critical 3, High 5, Medium 3, Low 1**.

---

## CP-01 — Critical — Night settlement implements a parallel, ungated planting path

**Finding.** A booked `plant` hire is settled at Night by `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (402–515). Before charging, it calls `#contractorBookingFieldEffect` (321–399), whose plant branch (364–388) builds a synthetic `plant_crop` work order for the booked field but takes `cropId` / `seedUnits` from **the first plant work order found anywhere in state** by `src/farmbench/engine/labor-system.ts#contractorBookingEffectInput` (553–580, `.find()` at 561–563), hardcodes `populationFactor: 1` (`coop-system.ts` 377), and calls `applyCropWorkOrderCompletion` directly. Consequences (all source-verified):
- a full contractor cost is charged (`coop-system.ts` 480–492) even when no effect input exists and the plant branch no-ops (365–366) — paid hire, no stand;
- a stand is written on the booked field from another field/crop/year's seed data, with **no second seed draw** (`src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` 1285–1348 is not on this path), bypassing `plant_field`'s inventory gate (`registry-work-order-planting.ts` 1044–1058), cold-soil gate (913–944), frost gate (962–1003), rotation warnings (91–198) and seed-SKU gates (716–835);
- `applyPlantCompletion` (`crop-completion.ts` 439+) recomputes population from borrowed `seedUnits` (467–478) but the synthetic order hardcodes `1`, so mismatched sizes throw (see CP-02).

This is the core enabling rule inverted: `hire_contractor` correctly rejects immediate use with `enablingTool:'plant_field'` (`machinery.ts` 974–993), yet Night silently performs an ungated planting without it.

**Fix.** In `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` and `src/farmbench/engine/labor-system.ts#contractorBookingEffectInput`: (1) persist `plantWorkOrderId` on the `contractor_booking` item when `hire_contractor` books a `plant` service (`src/farmbench/tools/registry/machinery.ts` 1149–1159) and resolve effects **only** from that id, scoped to `item.supplierId` and `item.dueYearIndex`; (2) require a matching `inputMarketSeedConsumption.workOrderIds` stamp before applying a plant effect, or consume seed for the synthetic order; (3) on missing/invalid effect data, emit a specific notice naming `plant_field` and **do not post the full cost**; (4) route settlement plant completion through the same gate helper used by `plant_field` (cold/frost/rotation/SKU) instead of bare `applyCropWorkOrderCompletion`.

**Positive regression.** Seed S, standard ruleset: book `plant` on field F for a future week, buy seed, run `plant_field` on F with that crop and full seedUnits before the due Night; at Night exactly one `contractor_expense` posting of `lockedCostCents` occurs, F has exactly one `cropStand`, seed inventory is drawn exactly once, reputation is not damaged.

**Negative regression.** Same seed: book `plant` on F but create a `plant_crop` work order on a different field G with different acreage, or create no work order at all; at Night no stand appears on F, no full cost is posted, a `CONTRACTOR_BOOKING_*` notice names `plant_field`, and no `TypeError` reaches `runTick`.

---

## CP-02 — Critical — Uncaught `TypeError` in Night settlement reaches the tick loop

**Finding.** `coop-system.ts#settleDueContractorBookings` calls `#contractorBookingFieldEffect` at line 479 without a try/catch. The called `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` 1397–1498) throws `TypeError` for an unknown field (1447–1450), missing crop (1455–1467), inconsistent seed data (471–478), no reference price (479–486), an occupied field or acreage mismatch (453–459). `src/farmbench/engine/tick.ts#runTick` (99–104) has no error boundary, unlike the scheduler which wraps the same call in try/catch (`scheduler/index.ts` 1660–1691 → `failCropSettlement`). Reachable with a booking on an already-planted field or a stale/foreign work order.

**Fix.** Wrap the settlement effect call in `coop-system.ts#settleDueContractorBookings`: on error, skip the field effect, emit a bounded `CONTRACTOR_BOOKING_SETTLEMENT_FAILED` notice carrying `errorMessage(error)` and `enablingTool:'plant_field'`, leave the booking recoverable, and post no expense — or fail the booking with the explicit 25% penalty. Mirror the scheduler's `failCropSettlement` semantics.

**Positive regression.** Booked plant + valid enabling plant on the booked field settles once with no thrown error and invariants pass at the next tick.

**Negative regression.** Booked plant + pre-existing `cropStand` on the booked field, or + a work order whose `seedUnits` do not match `seedRate × acres`, produces a `rejected`/notice outcome, unchanged cash, no second stand, and a 365-day tick loop that still reaches terminal state.

---

## CP-03 — Critical — Fractional acres pass validation and crash ledger posting

**Finding.** `src/farmbench/tools/registry/machinery.ts#hire_contractor.invoke` accepts booked `acres` with only `typeof === 'number'`, `>0`, `<= field.acres` (1001–1009); the generated schema types `acres` as `number`, not integer (`input-schema-fallbacks.ts#toolArgSchema` 592–593, 918). `lockedCostCents = ratePerAcre * acres` (1130) can therefore be fractional; the Night posting (`coop-system.ts` 480–492) and the cancel posting (`machinery.ts` 1459–1475) both call `postLedgerEntry`, which rejects non-safe-integer amounts with `TypeError` (`src/farmbench/engine/ledger.ts#validateEntries` 402–406). The immediate branch has the same defect (`machinery.ts` 1213, 1317–1329). Additionally the booked offered rate has only a lower bound (1112–1129), so `lockedCostCents` is caller-controlled upward.

**Fix.** In `machinery.ts#hire_contractor.invoke`, require `Number.isSafeInteger(acres)` and `Number.isSafeInteger(ratePerAcre)` in both branches before computing cost (mirroring the legacy branch at 905–908); add an upper bound for `ratePerAcre` derived from the published curve (e.g. `contractorQuotedRateCents` ceiling) or echo any overpayment into `ignoredArgs` and charge the quoted rate. Harden `coop-system.ts#settleDueContractorBookings` to quantize/validate `amountCents` before posting.

**Positive regression.** `hire_contractor` with `acres: 40`, `ratePerAcre >= quote` books and later settles a whole-cent `contractor_expense` posting; ledger balances.

**Negative regression.** `hire_contractor` with `acres: 40.5` (or a fractional offered rate) returns `VALIDATION_ERROR` at the tool boundary with no `scheduled` booking, no cash change and no Night ledger throw; a legacy state with fractional `amountCents` is refused with a notice rather than a crash.

---

## CP-04 — High — Honoured booked planting never earns `+2` standing

**Finding.** `+2` reputation is applied only in the immediate non-plant branch (`machinery.ts#hire_contractor.invoke` 1392–1406). The booked branch returns at 1160–1190 with no reputation call, and `coop-system.ts#settleDueContractorBookings` (402–515) has no `adjustReputation` import or call. The core entity path (book → plant → honour) therefore cannot raise the score, contradicting §3.10 and the published +2/−3 contract. Cancellation correctly applies −3 (`machinery.ts` 1477–1492).

**Fix.** In `coop-system.ts#settleDueContractorBookings`, after a successful single posting, call `adjustReputation(next, COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` once, guarded by the existing `NOTICE-CONTRACTOR-BOOKING-<id>` dedupe (417–418). Do not also award `+2` in `plant_field` for the same booking.

**Positive regression.** From score 50, one honoured `plant` booking yields exactly 52 on the next `get_contractor_market` call and the next booking reads the adjusted capacity factor 52/250 + 0.8 = 1.008.

**Negative regression.** Cancelling the same booking yields exactly 47; replaying the settlement twice (duplicate notice) leaves the score unchanged at 52/47, with one ledger posting.

---

## CP-05 — High — 25% penalty can be escaped by letting a booking lapse

**Finding.** `coop-system.ts#settleDueContractorBookings` defers a due booking up to three nights when cash is short (448–477), then removes it with `CONTRACTOR_BOOKING_EXPIRED` and **no** penalty or reputation change (421–446); bookings more than seven days stale expire the same way. An agent can spend cash elsewhere before the due Night and avoid the advertised 25% term that `machinery.ts#hire_contractor` (1012–1015) and `get_contractor_market` (879) publish as binding.

**Fix.** In the expiry branch (`coop-system.ts` 425–447), compute `cancellationPenaltyFromCostCents(item.amountCents)` and post `contractor_expense`/`cash` once (guarded by a new `NOTICE-CONTRACTOR-BOOKING-PENALTY-<id>` id), and call `adjustReputation(..., -3, 'contractor booking expired')`. If cash cannot cover the penalty, record an accounts-payable obligation rather than deleting the liability; remove only after settlement. Publish the expiry deadline in the observation.

**Positive regression.** Explicit `cancel_contractor_booking` posts exactly 25% of locked cost once and drops standing by 3.

**Negative regression.** A booking left unsettled past its window, with zero cash at due time, results in a 25% penalty obligation and −3 standing, not a silent deletion; a repeat run never posts twice.

---

## CP-06 — High — `plant_field` neither consumes nor validates the persisted booking

**Finding.** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (385–1123) has no `bookingId` argument, never reads `state.scheduled`, and does not check that a `plant` booking exists for the field or that the current day lies in the booked window. Conversely `machinery.ts#hire_contractor` booked path (1016–1190) stores a booking but never ties it to an enabling order. The two halves of the enabling loop are independent, so stage 4's "enabling action consumes persisted booking rather than caller-forged values" is not implemented.

**Fix.** Add optional `bookingId`/`booking_id` to `REQUIRED_TOOL_ARGS`-adjacent schema keys and to `createPlantingWorkOrder`: resolve the item from `state.scheduled` where `kind === 'contractor_booking'`, `productId === 'plant'`, `supplierId === fieldId`, `dueYearIndex` matches the clock and day is within `[dueDay, endDay]` (persist `endDay`, currently only echoed at 1175); stamp the consumed order id on the booking item; reject a mismatched/forged id with `CONTRACTOR_BOOKING_MISMATCH`. When a booking exists for the field, require its id for planting.

**Positive regression.** `plant_field` with the id returned by `hire_contractor` on the booked field inside the window consumes the booking once and plants the field.

**Negative regression.** `plant_field` with a booking id for a different field/service/week, or a replayed id, returns a specific rejection and does not establish a stand or alter the booking.

---

## CP-07 — High — `bookOnly` without `startDay` books (and settles) today, defeating the immediate-use redirect

**Finding.** `machinery.ts#hire_contractor.invoke` (971–973) treats `bookOnly` as a way to skip the `ENABLING_TOOL_REQUIRED` check, and line 1033–1034 defaults `startDay` to the current day. `settleDueContractorBookings` (`coop-system.ts` 408–414) charges that booking at the same Night. An agent can therefore obtain a same-day full-cost hire with no `plant_field`, despite the documented "immediate use is REJECTED and redirected". The advertised immediate-record branch (`machinery.ts` 1310–1316) is unreachable (early return at 974–993 and booked return at 1160–1190).

**Fix.** In `machinery.ts#hire_contractor.invoke`, if `bookOnly` is true and `startDay` is absent, return `VALIDATION_ERROR` naming `startDay` with advice to choose a future week; require `startDay > state.clock.day` for any booking that is not a next-year wrap (`dueYearIndex > state.clock.yearIndex`). Remove or explicitly reachability-guard the dead `planted_recorded` branch and correct the tool description (892–893).

**Positive regression.** `hire_contractor` with `service:'plant'`, `bookOnly:true` and no `startDay` returns `VALIDATION_ERROR` before any booking; with `startDay` in a future week it books without spending cash and settles only on that future Night.

**Negative regression.** `hire_contractor` with `startDay` equal to today returns `VALIDATION_ERROR` and no `scheduled` item; no same-day Night charge occurs without `plant_field`.

---

## CP-08 — High — Two read tools publish different contractor capacity for the same week

**Finding.** `machinery.ts#get_machinery_status.invoke` (206–233) computes `remainingByWeek` with `contractorAdjustedRemainingPct` (farm's own booked days + reputation score) and publishes adjusted `remainingCapacityPct`/`quotedRateCents` alongside **unadjusted** `bookedCrewDays`/`poolCrewDays`/`index` from `contractorWeekQuote`. `machinery.ts#get_contractor_market.invoke` (856–868) publishes raw, unadjusted `contractorWeekQuote` values and a `nextAvailableWeek` from those raw percentages. An agent comparing the two tools sees different booked share, rate and next available week for one service/week — materially misleading for a per-acre pricing decision.

**Fix.** Extract one `contractorMarketView(state, seed, weekCount)` in `machinery.ts` that applies `contractorContext` to every published field (`remainingCapacityPct`, `bookedCrewDays`, `quotedRateCents`, `index`, `nextAvailableWeek`) and call it from both `get_machinery_status` and `get_contractor_market`. Compute `nextAvailableWeek` with the same crew-size-aware predicate used by `bookContractor` (`contractor-capacity.ts` 303–311).

**Positive regression.** For a fixed seed after one `plant` booking, both tools report identical remaining pct, booked crew-days, quoted rate and `nextAvailableWeek` for every week.

**Negative regression.** After standing falls to 0, both tools show the same reduced capacity (0.8 factor) and correspondingly higher quote; at 100 both show the same 1.2 factor.

---

## CP-09 — Medium — Observation and shared-market read omit decision-critical contractor facts and next actions

**Finding.** `src/farmbench/engine/observe.ts#Observation.contractor` (1503–1513) and `observe-views.ts` (2372–2384) expose only booking `id`, `dueDay`, `dueYearIndex`, `amountCents` plus `npcContractorCapacityPct`: no service, field, crew-days, week, quoted/actual rate, reputation band, or enabling-tool guidance; no contractor deadline or enabling alert exists in `observe-alerts.ts` (source-verified absence). `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` (612–621) does not expose contractor capacity or `contractorSource`; that discriminator lives only on `advanced-systems.ts#competitorsTool` (1808–1811). Soil temperature and `allowExternalLabor` are published (`observe-views.ts` 1284; `observe.ts` 1749).

**Fix.** Extend the contractor observation block with `service`, `fieldId`, `weekIndex`, `crewDays`, `ratePerAcre`, `quotedRatePerAcre`, `contractorScore`/band, `enablingTool:'plant_field'` for `plant` bookings and a deadline entry for the due day. Add a `contractorSource`/capacity section to `sharedMarketReport` by reusing the `get_competitors` derivation. Add an alert for an unsettled plant booking inside seven days naming `plant_field` or `cancel_contractor_booking`.

**Positive regression.** After booking, `get_observation` names the field, week, locked cost and `plant_field`; `get_shared_market` reports `contractorSource` and capacity consistent with `get_competitors`.

**Negative regression.** With no bookings, the contractor block is empty and no stale enabling alert appears.

---

## CP-10 — Medium — Rate/penalty constant drift and reputation-blind availability

**Finding.** (a) `src/farmbench/engine/commercial-helpers.ts#contractorRate` hardcodes `2.5` (line 17) instead of importing `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` (68). (b) `contractor-capacity.ts#ContractorBooking.cancellationPenaltyCents` (191–199, set at 296) uses `rateCents × crewDays × 25%`, while the live tool charges `cancellationPenaltyFromCostCents(lockedCostCents)` (359–363, `machinery.ts` 1187–1188, 1451); the booking field is never consumed. (c) `contractor-capacity.ts#bookContractor` computes `nextAvailableWeek` from raw quotes (303–309), ignoring `contractorScore`, so the advertised rebooking week can still have zero reputation-adjusted capacity. (d) The booked offered rate has no upper bound (`machinery.ts` 1112–1129).

**Fix.** Import and use the ceiling constant in `contractorRate`; delete the unused booking penalty field or derive it from `lockedCostCents`; pass `contractorContext` into candidate-week quotes in `bookContractor` (and in `get_contractor_market`/`get_machinery_status` via CP-08); charge `min(offered, ceiling)` or echo the overpayment into `ignoredArgs`.

**Positive regression.** Changing the ceiling constant changes the published rate and the booked quote together; an agent rebooks into a week with positive adjusted capacity.

**Negative regression.** A 0-score farm is never directed to a week whose adjusted capacity is 0; an over-market offer never raises cash or lowers the charged rate below the quote.

---

## CP-11 — Medium — Year-blind drawdown, unplantable fields and unpersisted spec terms

**Finding.** `src/farmbench/tools/registry/machinery.ts#bookedCrewDaysForWeek` (105–118) groups bookings by `Math.floor((dueDay-1)/7)` only, ignoring `dueYearIndex`, so a booking scheduled for the same week next year draws down this year's pool. `hire_contractor` checks `field.energyUse` (998–1000) but not `field.enterpriseUse`, which `plant_field` refuses with `PRECONDITION_FAILED`/`terminate_land_enterprise` (`registry-work-order-planting.ts` 397–407), so a paid booking can be permanently unplantable. `endDay`, `grade` and `boundaryId` are echoed (`machinery.ts` 1172–1175) but never persisted in the booking item (1149–1159), so the tool's promised "written spec terms" have no settlement effect.

**Fix.** Include `dueYearIndex` in the `bookedCrewDaysForWeek` filter and in `contractorContext`; add the same `enterpriseUse` refusal to `hire_contractor` with `enablingTool:'terminate_land_enterprise'`; persist `endDay`, `grade` and `boundaryId` on the scheduled item and consume them in `settleDueContractorBookings`/CP-06 window checks.

**Positive regression.** A next-year booking does not reduce current-year capacity; a booked planting on an enterprise field is refused up front; a booking is refused outside its persisted `[startDay,endDay]` window.

**Negative regression.** A field with `enterpriseUse` set cannot produce a paid booking; a booking carried across the year boundary settles in its own year only.

---

## CP-12 — Low — Legacy cash sink, dead immediate-record branch, symbol and gate drift

**Finding.** (a) `machinery.ts#hire_contractor.invoke` keeps a legacy branch with no `service` (900–952) that debits `acres × caller-supplied rateCentsPerAcre` to `contractor_expense`/`cash` with no field, market quote, enabling tool, work order or reputation — the "immediate use is rejected" rule does not apply to it. (b) The advertised `planted_recorded`/`drilled_recorded` branch (1310–1316) and `opMap` entries (`machinery.ts` 1232–1233) are unreachable. (c) §4 names `hireContractorToolEntry` / `getContractorMarketToolEntry`, but both entries are inline in `machineryToolEntries`. (d) `cancel_contractor_booking` is absent from `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` (95–100), so cancellation remains callable when external labour is disabled.

**Fix.** Gate the legacy path behind an explicit `legacy:true` flag with a documented deprecation notice, or remove it and route all hires through service validation; delete the unreachable plant/drill record branch and correct the description; export the two tool entries as named symbols from `machinery.ts` while keeping single registration; add `cancel_contractor_booking` to `EXTERNAL_LABOR_GATED_TOOLS` if the no-external-labour run must prohibit all contractor interactions.

**Positive regression.** Every hire names a service, passes the enabling/market gates, and produces either a booking or a real field effect with one ledger posting.

**Negative regression.** A no-service `hire_contractor` call returns `VALIDATION_ERROR` with no cash change; with external labour disabled, both hire and cancel return `EXTERNAL_LABOR_DISABLED`.

---

## Cross-finding notes

- No source, test, catalog, config or `lat.md/` file was modified; no sibling folder was written to.
- No runtime success is claimed: every finding is `source-verified` and runtime is **not re-probed**.
- Materially distinct from generic reference profitability: root `README.md` publishes only scripted-driver NAVs and explicitly calls FarmBench a partial benchmark; no seed-specific `plant` persona result exists here.

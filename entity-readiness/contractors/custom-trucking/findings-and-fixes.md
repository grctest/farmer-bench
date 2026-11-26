# Findings and fixes — `trucking` custom-hire service

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/`. No runtime probe was authorized; no finding claims a runtime success or failure. Predicted failures are derived from source arithmetic and invariant/ledger code. IDs are `CT-xx`; the analogous `hauling` audit uses CH-xx (noted where useful).

## CT-01 — Critical — Fractional `acres` persists a fractional locked cost and faults the Night ledger

**Evidence.** `machinery.ts#machineryToolEntries` future branch validates only `typeof acres === 'number' && acres > 0 && acres <= field.acres` (`src/farmbench/tools/registry/machinery.ts:1001–1009`); the legacy cash-sink branch does check `Number.isSafeInteger` (`:905–908`). `lockedCostCents = ratePerAcre * acres` (`:1130`) with integer `ratePerAcre` (`:1115–1129`) is persisted to `scheduled[].amountCents` (`:1154`). At Night, `coop-system.ts#settleDueContractorBookings` selects items with `(amountCents ?? 0) > 0` (`src/farmbench/engine/coop-system.ts:409–414`) and calls `postLedgerEntry` (`:480–492`), whose `ledger.ts#validateEntries` throws `TypeError('ledger entry amount must be a positive safe integer')` on non-integer amounts (`src/farmbench/engine/ledger.ts:402–406`). The provider schema types `acres` as `{type:'number'}` via `toolArgSchema` (`src/farmbench/tools/input-schema-fallbacks.ts:918`), so `acres: 10.5` is schema-valid and reaches the handler. The immediate branch has the same missing integer guard and posts the fractional cost directly (`:1212–1213`, `:1317–1329`), throwing in the same validator.

**Fix.** Add `!Number.isSafeInteger(acres)` to the guard at `machinery.ts:1001–1009` (and the legacy check already covers `:905`), returning `VALIDATION_ERROR` with `{field:'acres', reason:'acres must be a positive safe integer'}`. Defensively round at `coop-system.ts:419` (`const costCents = Math.max(1, Math.round(item.amountCents ?? 0))`) so pre-existing fractional scheduled items cannot crash Night.

**Positive regression.** `hire_contractor` with `service:'trucking'`, a real `fieldId`, `acres: 100`, `startDay` in season → `OK`, integer `lockedCostCents`, exactly one balanced `contractor_expense`/`cash` posting at Night and a `CONTRACTOR_BOOKING_SETTLED` notice.

**Negative regression.** The same call with `acres: 10.5` → `VALIDATION_ERROR`, no `contractor_booking` item added, no ledger posting now or at any later tick (no harness fault).

## CT-02 — High — Legacy no-service cash-sink path bypasses trucking capacity, reputation and field identity

**Evidence.** When `service`/`operation` are absent, the handler takes a legacy branch (`machinery.ts:900–951`) that charges `contractorHireCents(acres, rate)` with **caller-supplied** `rateCentsPerAcre`, checks only positive safe-integer `acres`/`rate` and cash (`:904–922`), posts the expense (`:923–939`), and never touches `bookContractor`, `contractorContext`, standing, a `fieldId`, or any capacity. `hire_contractor` is registered once (`:888`) and exported with this path in the same schema, so an agent can obtain a `contractor_expense` debit with no service, no crew-day reservation, no reputation effect and no field binding — the advertised trucking model is bypassable through the same tool.

**Fix.** In `machinery.ts:900–951`, reject the no-service branch with `VALIDATION_ERROR` carrying `{reason:'service is required; use hire_contractor with service:trucking'}` (or gate it behind an explicit non-agent `legacy: true` flag echoed in `ignoredArgs`). Require the same `fieldId`, integer-acre, capacity and quote-floor checks on every posting path.

**Positive regression.** A call with `service:'trucking'` and a valid field/acres still validates capacity, posts the quote-derived cost and applies standing as today.

**Negative regression.** A call omitting `service` is rejected with no ledger posting and no state mutation; an over-high `rateCentsPerAcre` cannot create capacity or bypass the field check.

## CT-03 — High — Default quote is dime-denominated, 10× below the published 900–2250¢/acre curve

**Evidence.** `BASE_RATE_CENTS.trucking = 900` and `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` define a 900–2250 cents/acre curve (`src/farmbench/engine/contractor-capacity.ts:26–36`, `:68`; `src/farmbench/engine/commercial-helpers.ts#contractorRate:8–18`), but the handler defaults the accepted rate to `quotedRatePerAcre = Math.ceil(rateCents / 10)` (`machinery.ts:1111`, `:1212`) and multiplies by `acres` (`:1130`, `:1213`). An agent that relies on the published quote is charged ~90–225¢/acre, one tenth of the curve; an agent that supplies `rateCentsPerAcre` at or above the curve is charged correctly. The tool description (`machinery.ts:892–893`) and `get_contractor_market` output (`:849–850`) do not state the unit, so the economics are materially misleading. (Analogous to CH-02 for `hauling`.)

**Fix.** Make the default floor cents-denominated at `machinery.ts:1111` and `:1212` (`Math.ceil(future.booking.rateCents)`), keep the `ratePerAcre >= quotedRatePerAcre` guard (`:1115–1129`), and label the unit in both descriptions. If dime-denomination is intended, rename the field `rateDimesPerAcre` and compute cost as `ratePerAcre * 10 * acres`.

**Positive regression.** With the default quote and 100 acres, a `trucking` booking's `lockedCostCents` matches the published 900–2250¢/acre band and Night posts that exact amount once.

**Negative regression.** An offered `rateCentsPerAcre` below the published quote is rejected with `VALIDATION_ERROR` showing `quotedRatePerAcre`; no state mutation.

## CT-04 — High — `+2` for honouring is absent on Night-settled booked windows

**Evidence.** Immediate hires call `adjustReputation(COUNTERPARTY.contractor, 2, 'contractor job honoured')` (`machinery.ts:1391–1406`). A `bookOnly`/`startDay` window is settled by `coop-system.ts#settleDueContractorBookings` (`:402–515`), which posts the ledger, removes the item and emits a notice (`:479–512`) but never calls `adjustReputation`. Cancellation does call `adjustReputation(..., -3, ...)` (`machinery.ts:1476–1492`), so the relationship is asymmetric and the prompt's "+2 honouring applied once" gate fails for the booking path. (CH-03 analog.)

**Fix.** In `coop-system.ts#settleDueContractorBookings`, after the successful posting at `:493–512`, wrap the state with `adjustReputation(next, COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` exactly once inside the existing notice-id-guarded branch (`:417–418`); import `adjustReputation` and `COUNTERPARTY` from `reputation.ts`.

**Positive regression.** Book a `trucking` window, reach the due day with cash, settle → contractor score +2 once; a second Night leaves the score unchanged.

**Negative regression.** Cancel before due → score −3, 25% penalty posted, no +2 at any later tick.

## CT-05 — High — Recorded-only trucking hire still degrades an owned machine and posts extra fuel cash

**Evidence.** `opMap` maps `trucking → 'haul'` (`machinery.ts:1224–1235`), and the effect chain has branches only for `harvest`, `spray`, `till`, `plant` (`:1240–1316`), so `effectNote` stays `'recorded'` for trucking — no grain or field state moves. But the unconditional wear/fuel block (`:1330–1368`) picks the first serviceable owned machine, calls `applyMachineWear(workMachine, {hours: ceil(acres/5), wearFactor: 0.5})` (`:1343–1350`) and posts a second ledger debit to `fuel` with a `cash` credit (`:1351–1367`). A hired contractor crew is therefore charged against the farm's own machine condition and cash, violating the recorded-only contract and double-charging the farmer beyond the contractor expense.

**Fix.** Gate the wear/fuel block at `machinery.ts:1330–1368` on services that actually perform farm-owned field work (exclude `hauling`/`trucking`, and any service with `effectNote === 'recorded'`). Keep the block for `harvest`/`till` where the owned machine is genuinely implicated, and document that hired trucking uses contractor equipment.

**Positive regression.** A `trucking` hire posts only the contractor expense; machine condition and the `fuel` account balance are unchanged and `data.effect === 'recorded'`.

**Negative regression.** A `combine_harvest` hire on a mature crop still applies `applyCropWorkOrderCompletion` (`:1239–1280`) and retains its machine/fuel accounting.

## CT-06 — High — Recorded-only semantics and the real delivery enabling tool are never disclosed

**Evidence.** The `hire_contractor` description (`:892–893`) says "real field effect for harvest/spray/till" but never says trucking moves no grain or names the delivery path. The response data (`:1166–1189`, `:1407–1423`) has `effect` but no `recordedOnly` flag or `nextEnablingTool`. `observe-views.ts#contractor` (`:2372–2384`) exposes only booking id/dueDay/amountCents; Night notices (`coop-system.ts:433–511`) report settlement only; `profit-opportunities.ts#custom_capacity` (`:296–301`) says "Hire contractor capacity for field work … requires cash". An agent can therefore believe a paid trucking booking moved grain. (CH-04 analog.)

**Fix.** (1) Extend the `hire_contractor` description: "`trucking` is recorded only: it books crew-days and debits cost but moves no grain; deliver through `schedule_delivery` then `haul_load`/`sell_spot`." (2) Add `recordedOnly: service === 'trucking' || service === 'hauling'` and `nextEnablingTool: 'haul_load'` to the future/immediate response data. (3) Append the next-step hint to `CONTRACTOR_BOOKING_SETTLED` notices for `productId === 'trucking'` in `coop-system.ts:501–511`. (4) Correct `profit-opportunities.ts:296–301`.

**Positive regression.** After a trucking booking, the tool response and observation both say `recordedOnly: true` and name `haul_load` as the next enabling tool; the agent books trucking, then schedules and executes a real delivery.

**Negative regression.** A `till` hire still carries a real field effect and is not labelled `recordedOnly`; no tool credits a trucking booking with an inventory change.

## CT-07 — Medium — `get_contractor_market` ignores reputation and the farm's own bookings

**Evidence.** `machinery.ts:856–869` builds weeks from raw `contractorWeekQuote` and passes raw `remainingCapacityPct` to `nextWeekWithCapacity` (`:860–862`), while `get_machinery_status` applies `contractorAdjustedRemainingPct(..., contractorContext(...))` (`:209–218`). A damaged/trusted score (factor 0.8–1.2, `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:385–400`) or existing crew-day drawdown therefore changes the week the handler accepts but not the week the market tool advertises. (CH-05 analog.)

**Fix.** In `machinery.ts:856–869`, map each week's `remainingCapacityPct` and `quotedRateCents` through `contractorAdjustedRemainingPct(quote, contractorContext(state, service, firstWeek + offset))` and feed the adjusted percentages to `nextWeekWithCapacity`.

**Positive regression.** With score 0 and an existing week-31 booking, `get_contractor_market` and `get_machinery_status` report the same adjusted remaining pct and first bookable week as `hire_contractor`.

**Negative regression.** A raw-20% week with score 0 (factor 0.8 → 16%) is no longer shown as fully available; a booking there still obeys the adjusted check.

## CT-08 — Medium — The 9-week failure scan uses unadjusted candidate quotes

**Evidence.** `bookContractor`'s success path uses reputation- and booking-adjusted remaining capacity (`contractor-capacity.ts:279–283`), but its 9-candidate failure scan computes `candidateAvailable` from raw `contractorWeekQuote(...).remainingCapacityPct` (`:303–310`) and ignores the passed `contractorScore`/`bookedCrewDays`. `nextAvailableWeek` in the `CONTRACTOR_UNAVAILABLE` result (`:315`) can therefore name a week that the same handler will reject on the next call.

**Fix.** In `contractor-capacity.ts:303–310`, compute each candidate via `contractorAdjustedRemainingPct(candidate, options)` before testing `candidateAvailable >= crewDays`, threading `options.contractorScore` and `options.bookedCrewDays` into the scan.

**Positive regression.** After a peak-week `CONTRACTOR_UNAVAILABLE`, the returned `nextAvailableWeek` is accepted by an immediate retry with identical state.

**Negative regression.** A week that is full after the 0.8 reputation factor is never suggested as available to a blacklisted farm.

## CT-09 — Medium — `get_shared_market` omits `contractorSource`; `get_competitors` omits `trucking`

**Evidence.** `get_shared_market` (`foundation.ts:146–153`, handler `:817–818`) returns `sharedMarketReport` (`:612–620`) built only from `competitorArenaSummary` (`engine/competitor-arena.ts:196–233`), which has aggregate `npcContractorCapacityPct` but no `contractorSource`. The source field (`npc_arena`/`seeded_regional_market`) and per-service `contractorCapacity` rows exist only on `get_competitors` (`tools/registry/advanced-systems.ts:1805–1811`), whose `PUBLISHED_CONTRACTOR_SERVICES` list (`:111–117`) excludes `trucking`. The persona's shared-market discovery step therefore cannot see trucking capacity or its source. (CH-06 analog.)

**Fix.** Add `contractorSource` (same `(state.competitors?.competitors?.length ?? 0) > 0` predicate) and the `contractorCapacity` rows to `sharedMarketReport` at `foundation.ts:612–620`, and add `'trucking'` to `PUBLISHED_CONTRACTOR_SERVICES` at `advanced-systems.ts:111–117` (or document `get_competitors` as canonical and cross-reference it from `get_shared_market`).

**Positive regression.** With an arena, `get_shared_market` reports `contractorSource: 'npc_arena'` and a `trucking` capacity row; without one it reports `seeded_regional_market`.

**Negative regression.** Removing competitors flips both tools consistently to `seeded_regional_market`, with no stale source or missing trucking row.

## CT-10 — Medium — Pending `contractor_booking` liability is excluded from NAV until Night

**Evidence.** A future `trucking` booking persists `amountCents = lockedCostCents` in `state.scheduled` (`machinery.ts:1149–1159`) and is surfaced as a payable by `obligations-night.ts#upcomingObligationItems` (`:46–50`, `:104–114`). But `scoring.ts#outstandingObligationsCents` (`:1015–1029`) sums only `state.obligations`, `accounts_payable`, `taxes_payable`, mortgages and contracted lease rent; `computeNav` (`:635`) and `scoreFarmRun` (`:813`) therefore ignore the booked cost until `settleDueContractorBookings` debits cash (`coop-system.ts:480–492`). A 9-week-ahead booking is off-balance-sheet for weeks. (CH-07 analog.)

**Fix.** Add unsettled `contractor_booking` amounts to `outstandingObligationsCents` at `scoring.ts:1015–1029`: `state.scheduled.filter(i => i.kind === 'contractor_booking' && (i.amountCents ?? 0) > 0).reduce(...)`. Settlement removes the item (`coop-system.ts:500`), so no double-count occurs after payment.

**Positive regression.** Booking 100 acres at the published rate lowers NAV immediately by the locked cost; Night settlement lowers cash by the same amount and removes the scheduled liability, leaving NAV continuous.

**Negative regression.** Cancelling removes the liability and posts only the 25% penalty; no phantom payable remains.

## CT-11 — Medium — Declared phase is not enforced at the dispatcher boundary

**Evidence.** `hire_contractor` declares `phase: 'M/A/E'` (`machinery.ts:891`) and `availableToolsForState`/`toolsForPhase` filter by phase (`registry.ts:452–517`, `registry-types.ts#isToolAvailableInPhase:118–126`). `invokeToolCore` resolves via `findTool(name)` (`dispatcher.ts:937`) and never checks `isToolAvailableInPhase`; night mutations are blocked by the generic non-interactive gate (`:1014–1035`), but a reflection-phase direct call is not rejected on phase grounds. (CH-08 analog.)

**Fix.** Immediately after `findTool` at `dispatcher.ts:937`, reject when `!isToolAvailableInPhase(tool, phase)` with `PHASE_NOT_ALLOWED` data `{tool, phase, declaredPhase: tool.phase}` and no state mutation.

**Positive regression.** Morning `hire_contractor` still executes; the provider tool list is unchanged.

**Negative regression.** The same call at Night/Reflection returns `PHASE_NOT_ALLOWED` without charging or mutating state.

## CT-12 — Medium — Recorded-only semantics and booking metadata are not persisted with the scheduled item

**Evidence.** The persisted `contractor_booking` item carries `productId: service`, `supplierId: fieldId`, `quantity: crewDays`, `amountCents`, `dueDay`, `unit` (`machinery.ts:1149–1159`) but no `acres`, `weekIndex` or `effectKind`; `weekIndex`/`acres` exist only in the response (`:1171`, `:1181`). `coop-system.ts#contractorBookingFieldEffect` re-derives "no effect" from `productId` by falling through to `return state` (`:332–398`). A future change to the service map could silently turn a trucking booking into a field-effect booking. (CH-13 analog.)

**Fix.** Extend the scheduled item written at `machinery.ts:1149–1159` with `effectKind: 'recorded_only' | 'field_effect'` plus `acres` and `weekIndex`, and have `coop-system.ts#contractorBookingFieldEffect` branch on that persisted marker.

**Positive regression.** A persisted `trucking` booking survives restart with `effectKind: 'recorded_only'` and settles with no field effect.

**Negative regression.** A `till` booking carries `effectKind: 'field_effect'` and still applies `applyFieldOperationCompletion` (`coop-system.ts:389–397`).

## CT-13 — Low — `boundary_id` handler alias missing from the closed provider schema

**Evidence.** `hire_contractor` reads `stringArgAny(input, 'boundaryId', 'boundary_id')` (`machinery.ts:1017`); the generated key set for `hire_contractor` in `tools/input-schema-fallbacks.json` contains `boundaryId` but not `boundary_id`, and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422–571`) does not add it. `exportToolSchemas` uses `tool.inputSchema` (`registry.ts:586–644`), so `validateToolArgs` (`tool-validation.ts:39–71`) rejects the snake_case alias before the handler.

**Fix.** Add `boundary_id` to the `hire_contractor` key list in `src/farmbench/tools/input-schema-fallbacks.json` (regenerate with the schema script if the JSON is generated).

**Positive regression.** `hire_contractor` with `boundary_id` books the window and echoes `boundaryId`.

**Negative regression.** An over-64-char boundary still returns `VALIDATION_ERROR` for both spellings with no mutation.

## CT-14 — Low — `booking_id` alias missing from `cancel_contractor_booking` schema

**Evidence.** The cancellation handler reads `stringArgAny(input, 'bookingId', 'booking_id', 'id')` (`machinery.ts:1439`), but the generated key set contains `bookingId` and `id`, not `booking_id`. A provider sending the documented snake_case alias is rejected at validation.

**Fix.** Add `booking_id` to the `cancel_contractor_booking` key list in `src/farmbench/tools/input-schema-fallbacks.json`.

**Positive regression.** Cancelling with `booking_id` posts the 25% penalty and −3 standing.

**Negative regression.** Unknown booking id returns `UNKNOWN_BOOKING` with no mutation for both spellings.

## CT-15 — Low — `CONTRACTOR_RATE_CEILING_MULTIPLE` is published but unused

**Evidence.** `contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (`:68`) is exported to the public engine and manifest, but `commercial-helpers.ts#contractorRate` hardcodes `baseCents * 2.5` (`:17`) and never imports the constant. Changing the published ceiling would not change the rate. (CH-09 analog.)

**Fix.** Move the constant to a dependency-neutral module (or invert the import) and consume it in the `Math.min` at `commercial-helpers.ts:17`, re-exporting from `contractor-capacity.ts` for API compatibility.

**Positive regression.** Changing the constant to 3.0 raises the trucking quote ceiling to 2700¢/acre with no other edit.

**Negative regression.** With the constant at 2.5 the 2250¢/acre ceiling is unchanged at full booked share.

## CT-16 — Low — `ContractorBooking.cancellationPenaltyCents` is a dead, unit-mismatched field

**Evidence.** `ContractorBooking` declares `cancellationPenaltyCents` (`contractor-capacity.ts:191–199`); `bookContractor` fills it from `cancellationPenaltyCents(rateCents, crewDays)` (`:296`), i.e. cents-per-unit × crew-days × 0.25 (`:343–354`). The live handler ignores it in favour of `cancellationPenaltyFromCostCents(lockedCostCents)` (`machinery.ts:1187–1188`, `:1451`), so a consumer reading the booking object can see a penalty different from the amount actually debited. (CH-11 analog.)

**Fix.** Remove the field from `ContractorBooking` and `:296`, or compute it from the locked cost (`ratePerAcre × acres`) at the handler and expose that same value in both the booking response and cancellation.

**Positive regression.** Response `cancellationPenaltyCents` equals the amount debited by `cancel_contractor_booking` (25% of `lockedCostCents`).

**Negative regression.** No caller can read a stale penalty figure that disagrees with the posted penalty.

## CT-17 — Low — `axleLimitLb` is imported but never called on the delivery path

**Evidence.** `calibrated-livestock.ts#axleLimitLb` (`:486`) is imported by `engine/machinery.ts:4` with no call site in `src/`. The CDL gate is live for hired operators on haul work orders (`scheduler/index.ts#operatorQualifiedForOperation:293–304`, using `cdlGateForHaul` from `task-assignments.ts:274–299`), but no spring axle-weight limit is enforced anywhere on the real delivery path. The trucking hire does not waive CDL (it moves no grain), but the prompt's stage-6 axle predicate is unsatisfied in code. (CH-12 analog.)

**Fix.** Call `axleLimitLb(month)` in the real haul work-order gate (e.g. `createOperationWorkOrder`'s `haul` branch in `tools/registry-work-orders.ts` or `logistics.ts#haul_load:742–752`), rejecting over-limit loads with a specific code and naming the lighter-load path.

**Positive regression.** An over-axle spring load on `haul_load` is rejected; a compliant load still books and settles.

**Negative regression.** A `trucking` hire remains recorded-only and does not silently acquire or bypass a delivery gate.

## Gate coverage summary

| Finding | Gates affected |
|---|---|
| CT-01 | Executed, Settled+durable, Repeatable |
| CT-02 | Exposed, Executed, Effective, Settled |
| CT-03 | Effective, Observable, Repeatable/economical |
| CT-04 | Effective, Settled, Observable |
| CT-05 | Effective, Settled |
| CT-06 | Observable+recoverable, Executed |
| CT-07 | Observable, Reachable |
| CT-08 | Executed, Observable+recoverable |
| CT-09 | Exposed, Reachable, Observable |
| CT-10 | Settled+durable |
| CT-11 | Reachable, Executed |
| CT-12 | Settled+durable, Observable |
| CT-13 | Exposed (schema parity) |
| CT-14 | Exposed (schema parity) |
| CT-15 | Effective (single authority) |
| CT-16 | Observable, Settled |
| CT-17 | Effective (compliance on delivery) |

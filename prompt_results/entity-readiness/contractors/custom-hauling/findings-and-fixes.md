# Findings and fixes — `hauling` custom-hire service

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/`. No runtime probes were authorized, so no finding claims a runtime success/failure; where a runtime failure is predicted it is derived from source arithmetic and invariant code.

## CH-01 — Critical — Fractional acres persist a fractional locked cost and fault the Night ledger

**Evidence.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` future branch validates only `typeof acres === 'number' && acres > 0 && acres <= field.acres` (`machinery.ts:1001–1009`); the legacy branch does check `Number.isSafeInteger` (`:905–908`). `lockedCostCents = ratePerAcre * acres` (`:1130`) can be fractional and is persisted into `scheduled[].amountCents` (`:1154`). At Night, `coop-system.ts#settleDueContractorBookings` filters `(item.amountCents ?? 0) > 0` (`:413`) then calls `postLedgerEntry` (`:480–492`), whose `ledger.ts#validateEntries` rejects non-integers with `TypeError('ledger entry amount must be a positive safe integer')` (`:399–402`). Provider schema types `acres` as `{type:'number'}` (`input-schema-fallbacks.ts#toolArgSchema` :904–919), so the call is schema-valid. Example: 10.5 acres at a default quote of 71 → 745.5 cents.

**Fix.** In `machinery.ts:1001–1009`, add `!Number.isSafeInteger(acres)` to the guard for both the future and immediate branches, returning `VALIDATION_ERROR` with `{field:'acres', reason:'acres must be a positive whole number'}`. Defensively also floor/round in `coop-system.ts:419` (`const costCents = Math.max(1, Math.round(item.amountCents ?? 0))`) so legacy fractional scheduled items cannot fault Night.

**Positive regression.** `hire_contractor` with `service:'hauling'`, valid `fieldId`, `acres: 10`, `startDay` within horizon → `OK`, `lockedCostCents` integer, Night settlement posts exactly one balanced posting and a `CONTRACTOR_BOOKING_SETTLED` notice.

**Negative regression.** Same call with `acres: 10.5` → boundary/handler `VALIDATION_ERROR`, no `contractor_booking` item added, no ledger posting at any later tick (no harness fault).

## CH-02 — High — Published quote is in dimes; default locked cost is 10× below the 700–1750¢/acre curve

**Evidence.** `contractor-capacity.ts#BASE_RATE_CENTS.hauling = 700` (`:29`) and `commercial-helpers.ts#contractorRate` return cents per acre (`:8–18`). The handler computes `quotedRatePerAcre = Math.ceil(future.booking.rateCents / 10)` (`machinery.ts:1111`, `:1212`) and then `lockedCostCents = ratePerAcre * acres` (`:1130`, `:1213`). When the agent relies on the published quote (no `rateCentsPerAcre` supplied), it is charged ~70¢/acre instead of 700¢/acre. `contractorHireCents` confirms the intended unit is cents/acre (`equipment-acquisition.ts:79–84`). An agent that instead supplies `rateCentsPerAcre: 700` is charged correctly, so the defect is specifically the default quote unit.

**Fix.** In `machinery.ts:1111` and `:1212`, make the floor cents-denominated, e.g. `const quotedRatePerAcre = Math.ceil(future.booking.rateCents);` and keep the `ratePerAcre >= quotedRatePerAcre` check (`:1115–1129`). Update the `hire_contractor` description (`:892–893`) and `get_contractor_market` output documentation to state the unit explicitly. Alternatively, if dime-denominated quotes are intentional, compute cost as `ratePerAcre * 10 * acres` and label the field `rateDimesPerAcre` in all responses.

**Positive regression.** With base-700 rate and 100 acres, omitting `rateCentsPerAcre` produces `lockedCostCents = 70000` and a single ledger posting of 70000c to `contractor_expense`.

**Negative regression.** Offering `rateCentsPerAcre = 69` (or 6, if units stay in dimes) is rejected with `VALIDATION_ERROR` showing `quotedRatePerAcre`; no state mutation.

## CH-03 — High — +2 for honouring is missing on booked-window settlement

**Evidence.** Immediate hires call `adjustReputation(COUNTERPARTY.contractor, 2, 'contractor job honoured')` (`machinery.ts:1392–1406`). A `bookOnly`/`startDay` window is settled at Night by `coop-system.ts#settleDueContractorBookings` (`:402–515`), which posts the ledger, removes the item and emits a notice (`:479–512`) but never calls `adjustReputation`. Cancellation does call `adjustReputation(..., -3, ...)` (`machinery.ts:1477–1492`), so the relationship is asymmetric.

**Fix.** In `coop-system.ts#settleDueContractorBookings`, after the successful posting at `:493–512`, wrap the resulting state with `adjustReputation(next, COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` once (import `adjustReputation` and `COUNTERPARTY` from `reputation.ts`). The existing notice-id guard at `:417–418` already prevents a second settlement; keep the standing delta inside that same branch.

**Positive regression.** Book a window, reach due day with cash, settle → `contractor` score +2 exactly once; a second Night with the item removed leaves the score unchanged.

**Negative regression.** Cancel the same booking before due → score −3, penalty posted, no +2 at any later tick.

## CH-04 — High — Recorded-only nature and the real delivery enabling tool are never disclosed

**Evidence.** No tool description, observation, notice or opportunity states that a `hauling` hire posts cost/crew-days but moves no grain: `hire_contractor` description (`machinery.ts:892–893`) lists "real field effect for harvest/spray/till" only; `observe-views.ts#contractor` (`:2372–2384`) exposes booking id/dueDay/amount; Night notices `coop-system.ts:417–511` only report settlement; `profit-opportunities.ts#custom_capacity` (`:296–301`) says "Hire contractor capacity for field work … requires cash". The immediate path additionally applies `applyMachineWear` and posts fuel expense to an owned machine (`machinery.ts:1330–1368`) for a service that otherwise has no field effect.

**Fix.** (1) Extend the `hire_contractor` description with: "`hauling` is recorded only: it books crew-days and debits cost but moves no grain; deliver through the elevator/haul path (`scheduleHaul`, `haul_load`, `sell_spot`)." (2) Add a `recordedOnly: service === 'hauling' || service === 'trucking'` field to the response data (`:1166–1189`, `:1407–1423`) and to `observe-views.ts#contractor` bookings. (3) On `CONTRACTOR_BOOKING_SETTLED` for `productId === 'hauling'`, append the next-step hint to the notice message in `coop-system.ts:501–511`. (4) Correct `profit-opportunities.ts:296–301` to say "record a contractor booking (no grain movement)". (5) Gate the wear/fuel block at `machinery.ts:1330–1368` on a service that actually performs field work, excluding `hauling`/`trucking`.

**Positive regression.** After a `hauling` booking, `buildObservation` and the tool response both include `recordedOnly: true` and name the delivery tool; the agent can book hauling and then sell/deliver through the separate path.

**Negative regression.** A `combine_harvest` hire with a mature crop still produces the real harvest effect (`machinery.ts:1239–1280`) and does not carry `recordedOnly`; the mislabelled opportunity no longer claims field work for a recorded-only hire.

## CH-05 — Medium — `get_contractor_market` ignores reputation and own bookings

**Evidence.** `machinery.ts:857–869` builds weeks with raw `contractorWeekQuote` and feeds raw `remainingCapacityPct` to `nextWeekWithCapacity` (`:860–862`), while `get_machinery_status` applies `contractorAdjustedRemainingPct(..., contractorContext(...))` (`:209–218`). `bookContractor`'s failure scan also uses raw candidate quotes (`contractor-capacity.ts:303–310`). A blacklisted/trusted farm — or one with existing bookings — therefore sees a `nextWeekWithCapacity` that can differ from the week the handler will accept.

**Fix.** In `machinery.ts:856–869`, map each week's `remainingCapacityPct` (and derived `quotedRateCents`) through `contractorAdjustedRemainingPct(quote, contractorContext(state, service, firstWeek + offset))`, and pass those adjusted percentages to `nextWeekWithCapacity`. Same for the candidate scan in `contractor-capacity.ts:303–310`, threading `options.contractorScore` / `options.bookedCrewDays`.

**Positive regression.** With score 0 and an existing booking in week 31, both tools report the same adjusted remaining pct and the same first bookable week as `hire_contractor`.

**Negative regression.** A week at raw 20% remaining with score 0 (factor 0.8 → 16%) no longer appears as fully available in the market tool; booking that week still obeys the adjusted capacity check.

## CH-06 — Medium — `get_shared_market` lacks `contractorSource` and per-service capacity

**Evidence.** `get_shared_market` (`foundation.ts:146–153`, handler `:817–818`) returns `sharedMarketReport` (`:612–620`), which contains only `competitorArenaSummary` (`competitor-arena.ts#competitorArenaSummary` :196–233) with aggregate `npcContractorCapacityPct`. `contractorSource` (`npc_arena` / `seeded_regional_market`) is published only by `get_competitors` (`advanced-systems.ts:1808–1811`), together with `contractorCapacity` rows (`:1805–1807`).

**Fix.** Extend `sharedMarketReport` (`foundation.ts:612–620`) to include `contractorSource` derived by the same `(state.competitors?.competitors?.length ?? 0) > 0` predicate and the same `contractorCapacity` rows as `get_competitors`; alternatively, document `get_competitors` as the canonical source in `get_shared_market`'s description and add a cross-reference in the observation.

**Positive regression.** With an arena present, `get_shared_market` reports `contractorSource: 'npc_arena'` and a `hauling` capacity row; with no arena it reports `seeded_regional_market`.

**Negative regression.** Removing all competitors flips both tools to `seeded_regional_market` consistently; neither tool emits a stale source.

## CH-07 — Medium — Pending booked liability is omitted from NAV

**Evidence.** `scoring.ts#outstandingObligationsCents` (`:1015–1027`) sums only `state.obligations`, `accounts_payable`, `taxes_payable`, mortgages and contracted lease rent. A `contractor_booking` locked cost lives in `state.scheduled` (`machinery.ts:1154`) and is listed by `upcomingObligationItems` (`obligations-night.ts:46–50, 104–114`) but is never subtracted from NAV until Night settlement (`scoring.ts:506–508` reads cash only). A 9-week-ahead booking can therefore be off-balance-sheet for weeks.

**Fix.** In `scoring.ts#outstandingObligationsCents`, add the sum of `state.scheduled.filter(item => item.kind === 'contractor_booking' && (item.amountCents ?? 0) > 0 && !item.settled)` to the liability total. Settlement removes the item (`coop-system.ts:500`), so no double count occurs after payment.

**Positive regression.** Booking 100 acres at 700¢/acre reduces NAV by 70000c immediately; after Night settlement cash falls by 70000c and the scheduled liability disappears, leaving NAV continuous across the boundary.

**Negative regression.** Cancelling the booking restores NAV by the same amount only after the 25% penalty is posted; no liability remains for a removed booking.

## CH-08 — Medium — Phase gating is provider-list-only, not enforced at dispatch

**Evidence.** `hire_contractor` declares `phase: 'M/A/E'` (`machinery.ts:891`) and `availableToolsForState` filters by phase (`registry-types.ts#isToolAvailableInPhase` :118–126; `dispatcher.ts:480–482`). But `invokeToolCore` resolves the tool via `findTool(name)` (`dispatcher.ts:937`) and never checks `isToolAvailableInPhase`, so a direct dispatcher call can invoke the handler at Night or Reflection.

**Fix.** In `dispatcher.ts` immediately after `findTool(name)` at `:937`, reject when `!isToolAvailableInPhase(tool, phase)` with a specific `PHASE_NOT_ALLOWED` code carrying `{tool, phase, declaredPhase: tool.phase, enablingTool: 'advance_one_day'}` and no state mutation.

**Positive regression.** Morning `hire_contractor` still executes; the provider tool list remains unchanged.

**Negative regression.** The identical call at Night/Reflection returns `PHASE_NOT_ALLOWED` without charging or mutating state.

## CH-09 — Low — `CONTRACTOR_RATE_CEILING_MULTIPLE` is defined but not used

**Evidence.** `contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (`:68`); `commercial-helpers.ts#contractorRate` hardcodes `baseCents * 2.5` (`:17`) and does not import the constant.

**Fix.** Import `CONTRACTOR_RATE_CEILING_MULTIPLE` into `commercial-helpers.ts` (breaking the current import direction if necessary by moving the constant to a neutral module) and use it in the `Math.min` at `:17`.

**Positive regression.** Changing the published constant to 3.0 raises the quote ceiling to 2100¢/acre for `hauling` with no other edit.

**Negative regression.** At full booked share, the rate never exceeds the active constant; the current 1750¢ ceiling is unchanged when the constant stays 2.5.

## CH-10 — Low — `booking_id` handler alias missing from closed provider schema

**Evidence.** `cancel_contractor_booking` reads `stringArgAny(input, 'bookingId', 'booking_id', 'id')` (`machinery.ts:1439`). The closed provider schema key set (`input-schema-fallbacks.json#cancel_contractor_booking`) contains `bookingId` and `id` but not `booking_id`; export uses `tool.inputSchema` (`registry.ts#exportToolSchemas` :586–644), so an agent sending the snake_case alias is rejected by `validateToolArgs` (`tool-validation.ts:39–71`) before the handler sees it.

**Fix.** Add `booking_id` to the `cancel_contractor_booking` key list in `src/farmbench/tools/input-schema-fallbacks.json` (and regenerate if the file is generated).

**Positive regression.** `cancel_contractor_booking` with `booking_id: 'CONTRACTOR-hauling-220-1'` posts the 25% penalty and −3 standing.

**Negative regression.** Unknown booking id still returns `UNKNOWN_BOOKING` with no mutation for both spellings.

## CH-11 — Low — `ContractorBooking.cancellationPenaltyCents` is a unit-mismatched dead field

**Evidence.** `ContractorBooking` declares `cancellationPenaltyCents` (`contractor-capacity.ts:197`); `bookContractor` fills it with `cancellationPenaltyCents(rateCents, crewDays)` (`:296`) = cents/acre × crew-days × 0.25 (`:343–354`). The live handler ignores it and uses `cancellationPenaltyFromCostCents(lockedCostCents)` (`machinery.ts:1187–1188`, `:1451`).

**Fix.** Either remove the field from `ContractorBooking` and `:296`, or compute it from the locked cost (`ratePerAcre × acres`) at the handler and expose that value in the response so the advertised field equals the enforced penalty.

**Positive regression.** Response `cancellationPenaltyCents` equals the amount actually debited on later cancellation (25% of `lockedCostCents`).

**Negative regression.** No caller can read a stale penalty figure that differs from `cancel_contractor_booking`'s `penaltyCents`.

## CH-12 — Low — `axleLimitLb` is imported but never called (delivery-path compliance gate unwired)

**Evidence.** `calibrated-livestock.ts#axleLimitLb` (`:486–489`) is imported by `machinery.ts:4` with no call site anywhere in `src/` (grep). The prompt's stage-6 predicate that CDL/farm-exemption and axle limits remain enforced on the real delivery path is therefore not satisfied in code, though this is outside the booking mechanism itself.

**Fix.** Wire `axleLimitLb(month)` into the real haul work-order gate (e.g. `createOperationWorkOrder`'s `haul` branch in `registry-work-orders.ts:184–...` or `logistics.ts#scheduleHaulBooking` :418–470), rejecting over-limit loads with a specific code and naming the lighter-load or farm-exemption path.

**Positive regression.** An over-axle spring load on the delivery path is rejected; a compliant load still books and settles.

**Negative regression.** A `hauling` hire remains unaffected — it must not silently acquire or bypass a delivery gate.

## CH-13 — Low — Recorded-only nature is not persisted with the booking

**Evidence.** The persisted `contractor_booking` item (`machinery.ts:1149–1159`) carries `productId: service`, `supplierId: fieldId`, `quantity: crewDays`, `amountCents`, `dueDay` and `unit`, but no `acres`, `weekIndex` or `recordedOnly` marker. `weekIndex` and `acres` live only in the response (`:1171, 1181`), and the recorded-only behaviour is inferred downstream from `productId === 'hauling'` in `coop-system.ts#contractorBookingFieldEffect` (`:332–398`).

**Fix.** Extend the `ScheduledItemState` seam used for `contractor_booking` with `effectKind: 'recorded_only' | 'field_effect'` and `acres`/`weekIndex` metadata at `machinery.ts:1149–1159`, and have `coop-system.ts#contractorBookingFieldEffect` read that persisted marker rather than re-deriving it from `productId`.

**Positive regression.** A persisted `hauling` booking survives restart with `effectKind: 'recorded_only'` and settles with no field effect.

**Negative regression.** A `till` booking carries `effectKind: 'field_effect'` and still applies `applyFieldOperationCompletion` (`coop-system.ts:389–397`).

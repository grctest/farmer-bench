# Findings and fixes — custom spray contractor

Ranking: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift). All findings are **source-verified** unless marked otherwise; none are runtime-probed.

---

## CS-01 — Critical: booked spray auto-applies at Night without `spray_field` or label/PHI/REI/pollinator gates

A booked spraying window is settled by `settleDueContractorBookings` (`coop-system.ts:402-514`), which calls `contractorBookingFieldEffect` (`coop-system.ts:321-363`). That helper builds a synthetic, already-complete work order (`coop-system.ts:280-318`) with a fabricated `machineId:'CONTRACTOR'` and calls `applySprayWorkOrder` (`crop-operations.ts:867-905`) directly. It never goes through `createSprayWorkOrder` (`registry-work-orders.ts:893-1207`), `checkStandardSprayBlocks` (`:425` in `work-order-label-checks.ts`), `applySprayLabelChecks` (`:86`), or `maybeActivateCropWorkOrder` (`:1170`). The chemical and rate come from `contractorBookingEffectInput` (`labor-system.ts:554-580`), which takes the **first** spray work order anywhere in `state.workOrders` — not one bound to the booking or field. If none exists, `contractorBookingFieldEffect` returns unchanged state but the full locked cost is still posted (`coop-system.ts:480-492`). This inverts the advertised enabling-tool contract and allows ungated, cross-field/cross-chemical application.

**Fix:** In `src/farmbench/tools/registry/machinery.ts#hire_contractor` booking branch (`:1093-1164`), persist `sprayProductId`, `sprayRateLPerAcre`, and a `bookingId` on the scheduled item (extend `ScheduledItemState` seam in `engine/state/foundation-seams.ts`), and in `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` require a completed `spray_field` work order whose `effectData` carries that `bookingId` and matching field; route the effect through `createSprayWorkOrder`'s legal gate or call `checkStandardSprayBlocks`/`applySprayLabelChecks` before `applySprayWorkOrder` at `coop-system.ts:353`. If no matching application exists at due day, charge only the documented penalty, not the full locked cost.

- **Positive regression:** book a spraying window with a label-legal product/rate, execute a matching bound `spray_field` before the due day, advance Night: field pest/disease/residue moves once, `contractor_expense` posts once, standing +2.
- **Negative regression:** (a) book with no matching `spray_field` → no field effect and only the 25% penalty; (b) book field A but create a spray order for field B → `LABEL_VIOLATION`/no cross-field effect; (c) PHI/REI/pollinator-blocked spray order → no Night application and booking stays recoverable.

---

## CS-02 — Critical: fractional `acres` admitted, fractional locked cost crashes ledger

`machinery.ts:1001-1009` validates `acres` only as a positive number `<= field.acres` — no `Number.isSafeInteger`. The schema types `acres` as `{type:'number'}` (`input-schema-fallbacks.ts:911,918`). `lockedCostCents = ratePerAcre * acres` (`machinery.ts:1130`, also `:1213`) can be fractional; it is persisted as `scheduled.amountCents` (`:1154`) which the invariant hub does not integer-check (`invariants.ts:942-945` only checks `dueDay`). At Night, `postLedgerEntry` (`coop-system.ts:480`) calls `assertSafeInteger` (`ledger.ts:176` → `core/money.ts:22-27`), throwing a `RangeError` classified as a harness fault (`classifyToolError`/`HARNESS_ERROR`). Immediate non-spray paths throw synchronously from the handler.

**Fix:** In `src/farmbench/tools/registry/machinery.ts#hire_contractor` at `:1003`, require `Number.isSafeInteger(acres) && acres > 0 && acres <= field.acres`, returning `VALIDATION_ERROR` otherwise; mirror the check at the legacy path `:905-910`. Optionally add `scheduled.amountCents` to the safe-integer sweep in `src/farmbench/engine/state/invariants.ts#assertStateInvariants` near `:942`.

- **Positive regression:** `hire_contractor` with `acres: 40` (integer) books, `lockedCostCents` integer, Night settlement posts balanced entries and invariants pass.
- **Negative regression:** `hire_contractor` with `acres: 40.5` → `VALIDATION_ERROR`, no scheduled item, no ledger posting, no harness fault.

---

## CS-03 — High: exported `hire_contractor` schema cannot express service or booking controls

`TOOL_REGISTRY` builds a closed generated schema (`registry.ts:242-256,392-402`; `exportToolSchemas` `:586-630`) for `hire_contractor`, but `input-schema-fallbacks.ts` has no named entry and `COMMON_TOOL_ARG_KEYS` (`:422-571`) omits `service`, `operation`, `bookOnly`, `book_only`, `start_day`, `end_day`, `cancellationPct`, `rateCentsPerAcre`, `boundaryId`, `boundary_id`. `TOOL_ARG_ALIASES` (`registry-types.ts:206-245`) also omits them. The handler reads all of these (`machinery.ts:896-1129`). Dispatch validation is permissive (`runner/tool-validation.ts:39-71` uses the broad `validationInputSchema` at `registry.ts:411`), so a hand-crafted call can reach the handler, but a schema-conformant provider cannot advertise or legally send the arguments needed to book `spraying`; it falls into the legacy cash-sink branch (`machinery.ts:900-952`).

**Fix:** Add a `hire_contractor` entry to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` listing every handler key/alias, and extend `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` with an `anyOf` group for `['service','operation']` plus field id; add the snake_case aliases to `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`.

- **Positive regression:** `exportToolSchemas()` entry for `hire_contractor` accepts `service:'spraying'`, `fieldId`, `bookOnly`, `startDay`, `rateCentsPerAcre` and validator passes; dispatch books a spraying window.
- **Negative regression:** omitting `service`/field id → schema `VALIDATION_ERROR` before the handler; no legacy cash-sink posting.

---

## CS-04 — High: `+2` honouring reputation unreachable for spraying

`adjustReputation(...,+2,'contractor job honoured')` sits only in the immediate-use path (`machinery.ts:1392-1406`), which spraying never reaches because immediate use is rejected at `:974-993`. `settleDueContractorBookings` (`coop-system.ts:402-514`) posts the locked cost and removes the booking but never adjusts reputation. Only `-3` on cancellation (`machinery.ts:1477-1492`) applies, so the spraying relationship can only degrade; the capacity factor (`contractor-capacity.ts:385-400`, `0.8+score/250`) can therefore never rise through this service.

**Fix:** Call `adjustReputation(state, COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` once in `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` immediately before the state return at `:493-512` (after the successful posting and booking removal), gated on the booking not being a cancellation/expiry.

- **Positive regression:** book → settle at due day → contractor score increases by exactly 2 once; next booking sees higher capacity factor.
- **Negative regression:** cancel the same booking → score drops 3 and no +2 is applied; repeated ticks do not move score again.

---

## CS-05 — High: `get_contractor_market` reports raw quotes, not bookable capacity

`machinery.ts:856-868` publishes `contractorWeekQuote` directly, whose `remainingCapacityPct` and `quotedRateCents` ignore this farm's standing. Booking uses `contractorAdjustedRemainingPct` with reputation and prior bookings (`machinery.ts:1093-1099`; `contractor-capacity.ts:327-340`). `get_machinery_status` does apply the adjustment (`machinery.ts:214-217`), so the two public quote tools disagree about what is bookable and at what rate.

**Fix:** In `src/farmbench/tools/registry/machinery.ts#get_contractor_market` (`:857-863`), compute each week through `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))` and derive `quotedRateCents` from the adjusted percentage, exactly as `get_machinery_status` does at `:206-233`.

- **Positive regression:** with a damaged standing (score 0), both tools report the same reduced capacity and higher quote for `spraying` week 16.
- **Negative regression:** a week that is 0% bookable after adjustment is never shown as available by either tool; `nextWeekWithCapacity` agrees.

---

## CS-06 — Medium: `get_shared_market` omits `contractorSource`

`sharedMarketReport` (`foundation.ts:612-621`) returns `competitorArenaSummary` fields including `npcContractorCapacityPct` but no `contractorSource`. The `npc_arena`/`seeded_regional_market` discriminator is computed only by `get_competitors` (`advanced-systems.ts:1804-1811`). An agent following the prompt's discovery path through `get_shared_market` cannot tell which capacity authority applies.

**Fix:** Add `contractorSource` to `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` (derive from `(arena?.competitors?.length ?? 0) > 0 ? 'npc_arena' : 'seeded_regional_market'`) so `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` inherits it; keep `get_competitors` on the same helper.

- **Positive regression:** an arena with competitors → both tools report `npc_arena`; an empty arena → both report `seeded_regional_market`.
- **Negative regression:** removing competitors from state flips both readouts in the same tick; no stale source label.

---

## CS-07 — Medium: compact observation lacks contractor decision data and refusal alerts

`Observation.contractor` (`observe.ts:1503-1513`; `observe-views.ts:2372-2384`) carries only bookings (`id`, `dueDay`, `dueYearIndex`, `amountCents`) and `npcContractorCapacityPct`. It omits the 8-week quotes, booked share, crew-days, booked field, locked cost field detail, and whether the enabling application ran. `noticeEnablingTool` (`observe-alerts.ts:1550-1556`) maps neither `ENABLING_TOOL_REQUIRED` nor `CONTRACTOR_UNAVAILABLE`, and no notice is written for these refusals.

**Fix:** Extend `src/farmbench/engine/observe.ts#Observation.contractor` and `src/farmbench/engine/observe-views.ts` contractor view with the `spraying` quote row (reusing `contractorWeekQuote` and `contractorAdjustedRemainingPct`) plus `enablingApplied` derived from a booking-bound spray work order; add `ENABLING_TOOL_REQUIRED: 'spray_field'` and `CONTRACTOR_UNAVAILABLE: 'get_contractor_market'` to `NOTICE_TOOL_BY_CODE` in `src/farmbench/engine/observe-alerts.ts` and emit a notice from the two rejection branches in `machinery.ts`.

- **Positive regression:** after a `spraying` booking, observation shows booked week/field, locked cost, remaining crew-days and a `spray_field` next action; an immediate-use attempt yields an alert naming `spray_field`.
- **Negative regression:** 0% capacity produces a `CONTRACTOR_UNAVAILABLE` alert pointing to `get_contractor_market`, with no booked item created.

---

## CS-08 — Medium: `bookedCrewDaysForWeek` ignores year and expired bookings

`machinery.ts:104-118` computes the week from `(dueDay-1)/7` only, ignoring `dueYearIndex`, and sums `quantity` for every `contractor_booking` item still in `state.scheduled`. Night settlement removes items only when due and settled, or after >7 days overdue (`coop-system.ts:425-447`), so within a week after use the crew-days still suppress capacity, and same-day-of-year bookings in different years collide.

**Fix:** In `src/farmbench/tools/registry/machinery.ts#bookedCrewDaysForWeek`, filter on `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` and exclude items settled/consumed (rely on settlement removal) before reducing `quantity`.

- **Positive regression:** after a sprayed booking is settled and removed, the same week's remaining capacity returns to the seeded value on the next quote.
- **Negative regression:** a booking deferred past its window no longer reduces a later year's same week; two years' bookings do not stack.

---

## CS-09 — Medium: legacy cash-sink honours caller-supplied rate

`machinery.ts:900-952` accepts `acres` + `rateCentsPerAcre` with no service/field, checks only positivity/integer, and posts `contractor_expense`/cash at the caller's rate. Dispatch's broad schema admits the keys even though the exported schema does not, so a non-conformant but accepted call bypasses the contractor market entirely.

**Fix:** Remove the legacy branch at `machinery.ts:900-952`, or require `service` and derive the rate through `contractorQuotedRateCents` as the booking branch does at `:1111-1129`; return `VALIDATION_ERROR` for caller-only rates.

- **Positive regression:** a hire with no service is rejected with `VALIDATION_ERROR`; no ledger posting.
- **Negative regression:** a caller attempting `rateCentsPerAcre: 1_000_000` cannot post more than the published quote; cash unchanged on rejection.

---

## CS-10 — Low: `contractorRate` hardcodes the 2.5× ceiling

`commercial-helpers.ts:17` uses `baseCents * 2.5`, while `CONTRACTOR_RATE_CEILING_MULTIPLE` is declared at `contractor-capacity.ts:68`. Values agree today but a ceiling change would silently desynchronise the quote curve from the published constant.

**Fix:** In `src/farmbench/engine/commercial-helpers.ts#contractorRate`, import `CONTRACTOR_RATE_CEILING_MULTIPLE` from `./contractor-capacity.ts` (or move the constant to a dependency-free module to avoid a cycle) and use `baseCents * CONTRACTOR_RATE_CEILING_MULTIPLE`.

- **Positive regression:** changing the constant to 3.0 raises the cap to 3× base in both modules.
- **Negative regression:** at 0% remaining the helper still throws `CONTRACTOR_UNAVAILABLE` (`:12-14`) and never returns a rate.

---

## CS-11 — Low: prompt/Lat symbol and document drift

The prompt names `lat.md/crop-protection.md`, `hireContractorToolEntry` and `getContractorMarketToolEntry`; none exist in this tree. The tools are inline entries in `machinery.ts#machineryToolEntries` (`:842-884`, `:885-1427`), and label constraints are documented in `compliance-trade.md#Application label checks`. `lat locate` returns no matching section for the named symbols. This is documentation drift, not a functional defect.

**Fix:** Documentation-only: in `lat.md/machinery-labor.md#Contractor capacity` and `lat.md/tool-catalog.md#Machinery and labor`, link the actual entry array/symbol names, and add a `crop-protection` redirection to `compliance-trade.md#Application label checks`. No source change.

- **Positive regression:** `lat locate "hireContractorToolEntry"` resolves to the inline entry with a working source-symbol link.
- **Negative regression:** a reader following the contract's symbol list does not hit a missing file or unresolved link.

---

## Severity counts

| Severity | IDs | Count |
|---|---|---|
| Critical | CS-01, CS-02 | 2 |
| High | CS-03, CS-04, CS-05 | 3 |
| Medium | CS-06, CS-07, CS-08, CS-09 | 4 |
| Low | CS-10, CS-11 | 2 |

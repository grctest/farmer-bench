# Findings and fixes

Re-derived from the current tree on 2026-12-28 for `prompts/plan-prompt/contractors-02-custom-spraying.md`. Evidence class: `source-verified` only; no runtime probe was run.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

## Findings

| ID | Severity | Finding |
|---|---|---|
| F0 | Critical | A booked `spraying` window cannot be fulfilled without an owned spray-capable machine/operator; `spray_field` ignores contractor crew-days |
| F1 | High | Immediate `hire_contractor` spraying is a second application path that bypasses several `spray_field` gates and certified-operator requirements |
| F2 | High | Published contractor quote differs from the rate locked at booking; a trusted/arena state quotes below the offer floor |
| F3 | Medium | Booked spraying windows have no observation alert and no `nextEnablingTool: spray_field`; spraying quote strip omits `nextAvailableWeek` |
| F4 | Medium | `spray_field` accepts an unvalidated `bookingId` at creation; typos surface only as a Night forfeiture after chemical use |
| F5 | Medium | Observation spraying quotes omit `yearIndex`, arena NPC share and marker drawdown, diverging from `get_contractor_market` |
| F6 | Medium | `get_shared_market#contractorCapacity` omits the arena NPC share and marker drawdown and disagrees with its own `contractor.weeks` block |
| F7 | Low | The horizon/scan is 8 weeks, not the prompt's 9 weeks (docs and tests specify 8) |
| F8 | Low | No humidity or leaf-wetness spray gate exists in `ApplicationConditions` |
| F9 | Low | `hire_contractor` has no hand-written schema; the generated fallback omits handler-read keys |
| F10 | Medium | `settleDueContractorBookings` forfeits an unfulfilled spraying booking on its due Night; plant/drill get an awaiting-enablement deferral, spraying does not |
| F11 | Low | `contractorMarketView` publishes `nextAvailableWeek` as first week with ≥1 crew-day, not first week that fits the requested crew-days |
| F12 | Low | `lat.md/scheduler.md` says settlement defers unperformed spray work, but current code forfeits |

---

### F0 — Critical — Booked spraying cannot be enabled without an owned rig

**Evidence.** `hire_contractor` booking branch appends only a `contractor_booking` row (`src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`, ~lines 380–809). `spray_field` → `createSprayWorkOrder` → `maybeActivateCropWorkOrder(..., { requireRunnable: true })` → `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:274`) searches only `state.machinery.machines` and owned/employed operators. No code reads `contractor_booking` for binding; `bookingId` is only copied into `effectData` and checked at Night by `src/farmbench/engine/coop-system.ts#boundSprayApplication`. A no-rig farm gets `NO_CAPABLE_EQUIPMENT` (or a queued order), then `settleDueContractorBookings` forfeits 25% and −3 standing.

**Exact fix.** In `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (and/or `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore`), detect `order.operation === 'spray'` with a non-empty `order.effectData?.bookingId` that resolves to a live `contractor_booking` with `productId === 'spraying'` and `supplierId === order.fieldId`; if so, bind synthetic contractor capacity (`machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'`), skip the owned-machine/owned-operator requirement, and make `runScheduler` treat `CONTRACTOR` as qualified. Consume the booking's crew-days against the work order so the Night binding check is satisfied. If no matching booking exists, retain the current owned-equipment gate. Add a positive/negative regression in `tests/unit/entity-readiness/contractors-custom-spraying.test.ts`.

- **Positive regression:** farm with no sprayer and no certified worker books a spraying window, calls `spray_field` with the returned booking id, order completes, and Night settles the locked fee with +2 standing and no forfeiture.
- **Negative regression:** a booking for a different field (or no booking) cannot bind contractor capacity; the order remains refused/queued and the booking is not consumed.

---

### F1 — High — Immediate `hire_contractor` spraying bypasses `spray_field` gates

**Evidence.** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (operation `spray` branch, ~lines 1197–1390) accepts a `productId` + positive `rateLPerAcre` and calls `applySprayWorkOrder` with a synthetic `machineId: 'CONTRACTOR'` order. It runs `checkStandardSprayBlocks`, `applySprayLabelChecks` and `sprayPPEStocked`, but does not call `workWindowBlock`, `sprayDriftDecision`, `sprayThresholdBlock`, `labelRateExceeded`, `duplicateSprayForField`, or `operatorQualifiedForOperation` for a certified operator. It also does not bind a calibration/wear model. The `spray_field` path applies all of these in `src/farmbench/tools/registry/field-work.ts` (order 15).

**Exact fix.** Route the immediate spraying branch through `createSprayWorkOrder` after the same pre-checks used by the `spray_field` handler, requiring an operator who satisfies `operatorQualifiedForOperation(state, id, 'spray')` (or treat the contractor as a certified crew with the same cert evidence); or remove the immediate application path and return `ENABLING_TOOL_REQUIRED` naming `spray_field` for all immediate spraying requests.

- **Positive regression:** immediate `hire_contractor service:spraying` with a product and rate on a smoke/lightning day, high-drift day, below-threshold scouting day, over-max rate, duplicate same-day pass, or with no certified applicator is refused with the same code the `spray_field` path returns; no chemical is consumed.
- **Negative regression:** a booked spraying window + `spray_field` with a certified applicator still applies normally.

---

### F2 — High — Published quote and booked rate diverge

**Evidence.** `src/farmbench/tools/registry/machinery.ts#contractorMarketView` calls `contractorAdjustedRemainingPct(quote, contractorContext(...))` (standing + own bookings + arena NPC share) for `quotedRateCents`, while `src/farmbench/engine/contractor-capacity.ts#bookContractor` computes the locked rate with `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)` (raw seeded remainder). The handler then rejects any offer below that locked rate as `VALIDATION_ERROR`. Source arithmetic: standing 100 (factor 1.2), raw 50% remaining → published 60% quote 1120¢/acre, booking gate requires 1240¢/acre.

**Exact fix.** Introduce one shared context-aware quote helper (e.g. `contractorEffectiveQuote` in `contractor-capacity.ts`) used by both `contractorMarketView`/`sharedMarketReport`/observation and `bookContractor`, and use its `quotedRateCents` consistently for the published quote, the handler's offer floor and the locked amount. Alternatively, stop applying standing/arena/own-booking adjustments to `quotedRateCents` in the read surfaces if the booking gate is intentionally raw-only.

- **Positive regression:** at scores 0/50/100, with a prior booking and in an NPC arena, the `quotedRateCents` published by `get_machinery_status`/`get_contractor_market` equals the `ratePerAcre` returned by `hire_contractor` and an offer at the published quote succeeds.
- **Negative regression:** a below-quote offer is still refused with `VALIDATION_ERROR` and no booking is created.

---

### F3 — Medium — Spraying bookings lack observation alert and next-enabling tool

**Evidence.** `src/farmbench/engine/observe-views.ts` contractor booking mapping sets `enablingTool` for combine/plant/drill only and `nextEnablingTool` only for recorded-only services; spraying gets `null`. `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts` handles `baling`, `plant`/`drill`, `combine_harvest`; `tillBookingAlerts` handles `till`; there is no `spraying` alert. `contractor.quotes.spraying` has no `nextAvailableWeek`/`nextWeekWithCapacity`.

**Exact fix.** In `observe-views.ts`, set `enablingTool`/`nextEnablingTool` to `spray_field` for live spraying bookings whose `enablingApplied` is false, and include `nextAvailableWeek` on the spraying quote block. In `observe-alerts.ts#contractorBookingAlerts`, add a spraying branch emitting `contractor:spraying:<id>` with the locked cost, field, week, penalty and `enablingTool: 'spray_field'`/`cancel_contractor_booking`.

- **Positive regression:** `buildObservation` for a booked, unapplied spraying window has an alert whose `enablingTool` is `spray_field` and a booking row with `nextEnablingTool: 'spray_field'`.
- **Negative regression:** once `enablingApplied` is true (or after settlement/cancellation), the alert is absent.

---

### F4 — Medium — `spray_field` does not validate `bookingId` at creation

**Evidence.** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (~lines 2414–2429) copies `stringArgAny(input, 'bookingId', 'booking_id')` into `effectData.bookingId` with no lookup. Only `src/farmbench/engine/coop-system.ts#boundSprayApplication` verifies the match at Night. A typo or cross-field id applies the chemical on the named field and then forfeits the real booking (25% + −3).

**Exact fix.** In `createSprayWorkOrder` (or the `spray_field` handler), resolve the supplied id against `state.scheduled` for `kind === 'contractor_booking'`, `productId === 'spraying'`, `supplierId === fieldId`, and not already fulfilled; return `UNKNOWN_BOOKING` or `BOOKING_FIELD_MISMATCH` before any inventory or work-order mutation. Optionally reject if a completed bound order already exists.

- **Positive regression:** `spray_field` with a typo'd or other-field `booking_id` returns `UNKNOWN_BOOKING`/`BOOKING_FIELD_MISMATCH`, consumes no product and leaves the booking intact.
- **Negative regression:** a valid `booking_id` for the same field proceeds and later settles without a forfeiture.

---

### F5 — Medium — Observation spraying quote divergence

**Evidence.** `src/farmbench/engine/observe-views.ts` `sprayingWeeks` calls `contractorWeekQuote(sprayingSeed, 'spraying', weekIndex)` without `clock.yearIndex`; its `contractorAdjustedRemainingPct` call omits `npcBookedSharePct` and `bookedCrewDaysForWeek` marker drawdown. Per-booking quotes (`contractorQuote` at ~line 8124) also omit `yearIndex`. The read tools pass `yearIndex` and `contractorContext`.

**Exact fix.** Replace the hand-built `sprayingWeeks`/per-booking quote with a shared `contractorQuoteRow(state, seed, service, weekIndex, yearIndex)` that passes `yearIndex`, `contractorContext(...)` (markers + arena share) and computes `availableCrewDays` with `contractorAvailableCrewDays`; use it for all services in the observation.

- **Positive regression:** in year 2 with an NPC arena and an immediate-hire marker, observation `remainingCapacityPct`/`availableCrewDays` for spraying equals `get_contractor_market` for the same week.
- **Negative regression:** a fresh year-0 no-arena farm with no bookings yields the same values as today.

---

### F6 — Medium — `get_shared_market` capacity blocks disagree

**Evidence.** `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` applies `npcBookedSharePct` in `contractor.weeks` (~line 1007) but not in `contractorCapacity` (~lines 1024–1055); both count only scheduled bookings (not markers), and `contractorCapacity` groups by `dueDay` week rather than the shared `bookedCrewDaysForWeek` helper.

**Exact fix.** Use one helper (`contractorCapacityRow` using `contractorContext`/`bookedCrewDaysForWeek`) for both `contractor.weeks` and `contractorCapacity`; include the arena NPC share and markers in both.

- **Positive regression:** in a state with competitors present and an immediate spraying hire, both shared-market blocks report the same `remainingCapacityPct` as `get_contractor_market`.
- **Negative regression:** no-arena, no-booking state reports the unchanged seeded pool.

---

### F7 — Low — 8-week horizon versus prompt's 9-week scan

**Evidence.** `src/farmbench/engine/contractor-capacity.ts#bookContractor` builds `candidateQuotes` of length 8; `hire_contractor` rejects `absoluteWeek > currentAbsoluteWeek + 7`; `get_machinery_status`/`get_contractor_market` publish 8 weeks; `lat.md/tests/unit-root.md` `contractor-quote` specifies exactly eight weeks; `lat.md/tool-catalog` and `lat.md/machinery-labor` describe the eight-week quote surface.

**Exact fix.** No action is needed unless the product requirement is 9 weeks. If so, change the horizon guard, `candidateQuotes` length, both read surfaces' `weekCount`, the observation strips, and the published tests/docs together (single constant). Otherwise correct the prompt wording to 8 weeks.

- **Positive regression (if extended):** a 9th-week booking is accepted when capacity exists; a 10th-week booking is rejected with `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** a current-week+7 booking continues to succeed and a current-week+8 booking is rejected.

---

### F8 — Low — No humidity/leaf-wetness spray gate

**Evidence.** `src/farmbench/engine/application-constraints.ts#ApplicationConditions` has no humidity or leaf-wetness entries and `checkZoneSprayBlocks` does not feed one; `leafWetnessHours` is used only by the disease model (see `lat.md/crop-operations.md`). The prompt lists humidity/leaf-wetness as gates to verify.

**Exact fix.** If these gates are intended, add `relativeHumidityPct` and `leafWetnessHours` to `ApplicationConditions`, populate them from `sprayDecisionWeather`, add label/policy reasons (e.g. `HUMIDITY_HIGH`, `LEAF_WET`), and include them in `STRICT_BLOCKING_LABEL_REASONS` or the documented standard/strict split. If they are not intended, update the prompt/docs so they are marked out of scope.

- **Positive regression:** a spray at 98% RH or with wet leaves is blocked/priced as the policy specifies and names the enabling tool.
- **Negative regression:** dry/warm conditions leave the current `spray_field` result unchanged.

---

### F9 — Low — `hire_contractor` generated schema omits handler-read keys

**Evidence.** `hireContractorToolEntry` has no `inputSchema`, so `registry.ts#fallbackInputSchema` builds a closed schema from `fallbackArgKeysFor('hire_contractor')`. That set includes the sprayed keys and crop/seed keys added in `input-schema-fallbacks.ts#CONTRACTOR_BOOKING_HANDLER_ARG_KEYS`, but misses handler-read keys including `expiredStockOverride`/`expired_stock_override` (read in the immediate spray branch) and combine settings (`headerId`/`header_id`/`header`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`).

**Exact fix.** Add a hand-written `inputSchema` to `hireContractorToolEntry` (or extend `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` and the generated JSON) covering every key the handler reads.

- **Positive regression:** `validateToolArgs` accepts `expiredStockOverride` and the listed combine settings for `hire_contractor`, and a native provider call reaches the handler.
- **Negative regression:** an unknown key is still rejected by the closed schema.

---

### F10 — Medium — No awaiting-enablement deferral for spraying bookings

**Evidence.** `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` uses `deferAwaitingEnablement` only for `plant`/`drill`; for `spraying` with no completed bound application it immediately calls `settleBookingForfeiture` (25% + −3). A `spray_field` order created on the due day that is still queued/completing at Night therefore still forfeits.

**Exact fix.** In `settleDueContractorBookings`, mirror the plant/drill deferral for spraying when a `spray_field` order exists for that field/booking but is not yet complete (and before 3 deferrals), with a `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT`-style notice naming `spray_field`; forfeit only when no application is in flight or after the deferral cap.

- **Positive regression:** a spraying booking due today with a queued bound `spray_field` defers one day with a notice naming `spray_field` and no 25% debit; it settles once the order completes.
- **Negative regression:** a booking with no bound application and no in-flight order still forfeits with the 25% penalty and −3 standing.

---

### F11 — Low — `nextAvailableWeek` ignores requested crew-days

**Evidence.** `src/farmbench/tools/registry/machinery.ts#contractorMarketView` computes `nextOffset = weeks.findIndex((week) => week.availableCrewDays >= 1)`. A 100-acre request needs 10 crew-days; a week with 1–9 free crew-days is advertised as next available but `hire_contractor` refuses it.

**Exact fix.** Use `nextWeekWithCapacityFor(weeks, 0, crewDays)` when the request size is known, or publish `nextWeekWithCapacity` for a 1-crew-day reference and a requested `crewDays` helper; in the hire path, continue using `nextAvailableWeekForService`.

- **Positive regression:** with 9 free crew-days next week and 15 the week after, the `nextAvailableWeek` for a 100-acre field is the week after.
- **Negative regression:** for a 10-acre field (1 crew-day), next week is returned.

---

### F12 — Low — Documentation says spraying settlement defers

**Evidence.** `lat.md/scheduler.md` (Contractor service contracts) says `settleDueContractorBookings` "defers unperformed harvest/spray work"; current source defers harvest (and plant/drill) but forfeits spraying. This is the same behavior gap as F10 but in docs.

**Exact fix.** Either implement the spraying deferral (F10) and keep the doc, or correct `lat.md/scheduler.md` to say harvest/plant/drill defer while unapplied spraying forfeits. The source remains authoritative.

- **Positive regression:** a doc-accuracy test checks the sentence against the code path, or the code implements the documented deferral.
- **Negative regression:** no behavior change in settlement for other services.

---

## Notes on prior caveats / prompt current-implementation notes (re-verified in current source)

- **Resolved:** `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching `fieldId` and `bookingId` before a spraying booking settles; an unbound/cross-field order forfeits instead of settling (verified at `src/farmbench/engine/coop-system.ts:1014` and `:1494`).
- **Resolved:** immediate productless `hire_contractor service:spraying` returns `ENABLING_TOOL_REQUIRED` naming `spray_field`; the tool's availability is gated by `externalLaborAllowed` (verified in `hire-contractor.ts` and `registry.ts`).
- **Resolved:** Night +2 settlement / −3 cancellation and the 25% forfeiture post once in `coop-system.ts`.
- **Partially resolved caveat (SP-01 / F1):** the prompt's note said immediate spraying "applies through `applySprayWorkOrder` without `spray_field`'s label/PHI/REI and certification gates". In the current tree, `checkStandardSprayBlocks` and `applySprayLabelChecks` *are* called in the immediate branch, so PHI/REI/plant-back/buffer/unlabeled blocks do run. What remains absent is the outer `spray_field` chain (`workWindowBlock`, `sprayDriftDecision`, `sprayThresholdBlock`, `labelRateExceeded`, `duplicateSprayForField`), the certified-operator gate (`operatorQualifiedForOperation`), and calibrated-sprayer consequences. F1 reflects the current, narrowed gap.
- **Remaining:** F0 (no-rig booked fulfilment), F2 (quote/charge divergence), F7 (8 vs 9 weeks), F9 (schema omissions), and the prompt's "no runtime probe" caveat all remain open.

## Finding-to-stage map

| Stage | Findings |
|---|---|
| 01 Identity/discovery | F3, F5, F7, F9 |
| 02 Effect vs record | F0, F1, F4 |
| 03 Seasonal capacity | F7, F11 |
| 04 Booking/lead time | F4, F7, F10, F11 |
| 05 Pricing/reputation | F2, F9 |
| 06 Quality/enabling gates | F1, F8 |
| 07 Cancellation/failures | F4, F10 |
| 08 Fields/herds/machines/staff | F0 |
| 09 Settlement/NAV | none open |
| 10 Standing | F2 (quote side-effect) |
| 11 Observation | F3, F5, F6 |
| 12 Profit/repeatability | F0, F10; economic not re-probed |

---

## Implementation status (2026-12-31)

All findings were re-derived against the current tree before editing. F2, F5, F6 and F7 were already fixed in the tree at the time of implementation (shared pricing helper, state-context observation quotes, shared-market context, nine-week booking horizon with eight-week quote surface); they are verified by the tests named below. The remaining findings were implemented in source and verified by targeted tests. No finding is left partial or deferred.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F0 | Critical | Implemented and verified | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (new spray contractor-booking branch mirroring the plant branch; completes the bound order with `machineId/operatorId = 'CONTRACTOR'`) | `custom-spraying implementation fixes > F0 booked spraying completes without an owned sprayer and settles`; `F0 an unbound spray order cannot bind contractor capacity` (both in `tests/unit/entity-readiness/contractors-custom-spraying.test.ts`); standalone probe `probes/f0-no-rig-spray.ts` observed `spray OK` then `CONTRACTOR_BOOKING_SETTLED` with no forfeiture | A no-rig farm can now fulfil a booked spraying window through `spray_field`; no-booking orders still queue/refuse as before |
| F1 | High | Implemented and verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (immediate spray now calls `workWindowBlock`, `sprayThresholdBlock`, `duplicateSprayForField`, the strict `sprayDriftDecision` hold, and requires a certified+qualified operator via `applicatorCertifiedFor` + `operatorQualifiedForOperation`) | `custom-spraying implementation fixes > F1 immediate contractor spray shares the spray_field threshold gate`; probe `probes/f1-immediate-gate.ts` showed both `hire_contractor` immediate spray and `spray_field` return the same `ENABLING_TOOL_REQUIRED/SCOUT_REQUIRED` | Immediate hire spraying can no longer bypass field-window, scouting-threshold, duplicate-pass, strict drift or operator gates |
| F2 | High | Implemented and verified (already in tree) | `src/farmbench/engine/contractor-capacity.ts#contractorPriceRateCents` shared by `contractorMarketView`, `bookContractor`, shared-market and observation | `CS-05 market quote mirrors reputation-adjusted bookable capacity`; `F5/F6 observation and shared-market spraying quotes agree with get_contractor_market` | None beyond the in-tree fix (published quote now equals locked rate) |
| F3 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`enablingApplied` computed first; `enablingTool`/`nextEnablingTool` set to `spray_field` for unapplied spraying bookings; spraying quote publishes `nextAvailableWeek`/`nextWeekWithCapacity`); `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts` (new `contractor:spraying:<id>` alert) | `custom-spraying implementation fixes > F3 booked spraying alerts with spray_field and exposes nextAvailableWeek` | Booked spraying windows now raise an observation alert and point at `spray_field` |
| F4 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (validates supplied `bookingId` against a live `spraying` booking for the same field and rejects reuse before any inventory/work-order mutation) | `custom-spraying implementation fixes > F4 spray_field rejects unknown or cross-field booking ids before consuming stock` | Unknown/cross-field/reused booking ids are refused with `UNKNOWN_BOOKING` / `BOOKING_ALREADY_USED` instead of surfacing at Night |
| F5 | Medium | Implemented and verified (already in tree) | `src/farmbench/engine/observe-views.ts` (§quoteWeeksFor uses `contractorContext`, `clock.yearIndex`, `contractorPriceRateCents`, `contractorAvailableCrewDays`) | `F5/F6 observation and shared-market spraying quotes agree with get_contractor_market` | None beyond the in-tree fix |
| F6 | Medium | Implemented and verified (already in tree) | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` (both blocks use `contractorContext`) | `F5/F6 observation and shared-market spraying quotes agree with get_contractor_market` | None beyond the in-tree fix |
| F7 | Low | Implemented and verified (already in tree) | `src/farmbench/engine/contractor-capacity.ts#bookContractor` (9-week candidate scan) and `hire-contractor.ts` (nine-week horizon guard, 8-week quote surface) | `CS-07` (beyond-horizon refusal), `CT-10` in `contractors-custom-tillage.test.ts` | None beyond the in-tree fix: prompt's 8-week quote surface + 9-week-ahead scan is satisfied |
| F8 | Low | Implemented and verified | `src/farmbench/engine/application-constraints.ts` (`ApplicationConditions.relativeHumidityPct`/`leafWetnessHours`, `HUMIDITY_HIGH`/`LEAF_WET` reasons, `SPRAY_HUMIDITY_LIMIT_PCT`, `SPRAY_LEAF_WETNESS_LIMIT_HOURS`, checks in `checkApplicationLabel` and `applicationViolationReasons`, added to `ALL_LABEL_REASONS` and strict-policy set); `src/farmbench/tools/work-order-label-checks.ts` populates both from `sprayDecisionWeather` and the persisted stand | `custom-spraying implementation fixes > F8 humidity and leaf-wetness conditions cut as label reasons` | High humidity and wet-canopy conditions are now priced label cuts in standard mode and hard blocks in strict mode |
| F9 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts` (closed hand-written `HIRE_CONTRACTOR_INPUT_SCHEMA` with every handler-read key/alias) and `src/farmbench/tools/input-schema-fallbacks.ts#CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` | `custom-spraying implementation fixes > F9 hire_contractor schema accepts handler-read override and combine keys`; `CS-03`; `CT-06` | `hire_contractor` now exposes only its real argument surface (with aliases), removing the generated vocabulary |
| F10 | Medium | Implemented and verified | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (spraying defers via `deferAwaitingEnablement(..., 'spray_field')` when a bound `spray_field` order is in flight) and `deferAwaitingEnablement` (parameterised enabling tool/message) | `custom-spraying implementation fixes > F10 a spraying booking with an in-flight spray_field defers instead of forfeiting`; existing `CS-01` unbound forfeiture still passes | An in-flight bound spray no longer forfeits; unused spraying bookings still forfeit after the deferral cap |
| F11 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (requested crew-days derived from named field acres; `nextAvailableWeek` finds a week that can absorb them) | `custom-spraying implementation fixes > F11 nextAvailableWeek fits the requested field crew-days` | `nextAvailableWeek` now reflects bookable capacity for the requested field |
| F12 | Low | Implemented and verified | `lat.md/scheduler.md` (Contractor service contracts wording updated to match the implemented spray deferral/forfeiture split) | `bun run scripts/check-lat-coverage.ts` exit 0 (no diagnostics for scheduler.md) | Documentation-only |

### Notes on verification environment

- `bun test tests/unit/entity-readiness/contractors-custom-spraying.test.ts`: 20 pass, 0 fail.
- `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts`: 29 pass, 0 fail.
- `bun test tests/unit/tools/work-order-label-zones.test.ts tests/unit/engine/wind-drift-readiness.test.ts`: 22 pass, 0 fail.
- `bun test tests/unit/engine/contractor-forfeiture.test.ts tests/unit/engine/contractor-notice-text.test.ts`: 16 pass, 0 fail.
- `bun test tests/unit/tools/wave6-tool-contract-parity.test.ts`: 5 pass (immediate contractor spray parity retained).
- `bun test tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts`: 16 pass, 1 fail (`FB-SP-03` uses catalog product `glyphosate`, which is not present in `src/farmbench/catalog/data/products/crop_protection.json`; the failure is `UNKNOWN_ID` from the catalog lookup and predates these changes).
- `bun run types` did not complete within 240 seconds in this environment (terminated); no type diagnostics were produced.
- `bunx biome check` on all touched files: no errors (only pre-existing warnings).

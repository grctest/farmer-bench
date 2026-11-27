# Findings and fixes — Custom planting

Source-first audit of 2026-11-27. Severity rubric: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 4 | C-01, C-03, C-05, PLANT-06 |
| Low | 2 | C-02, C-04 |

## C-01 — `get_machinery_status` publishes only the first week of the nine-week quote table, not an 8-week surface (Medium)

**Evidence:** `machinery.ts:715-720` calls `contractorMarketView(state, seed, 9)` then maps `row.weeks[0]`; the full nine-week rows are only in `get_contractor_market` (`machinery.ts:1967-1999`). `src/farmbench/lat.md` is not authority; the prompt's "8-week quote surface in get_machinery_status" is stale as to both count and tool.

**Fix (exact file/symbol):** `src/farmbench/tools/registry/machinery.ts#getMachineryStatusToolEntry.invoke` — publish the full `row.weeks` array (slice to 8 if the published contract is 8 weeks) or update the design doc and prompt to the nine-week/first-week reality.

**Positive regression scenario:** A reader of `get_machinery_status` sees `weeks.length === 8/9` for the service and a matching `nextAvailableWeek`.

**Negative regression scenario:** A reader of `get_machinery_status` sees one week and cannot plan a booking window from that tool alone.

## C-03 — Next-available-week hint reuses the current-week capacity context for every candidate week (Medium)

**Evidence:** `machinery.ts:2284-2289` passes `contractorContext(state, service, currentWeek)` to `nextWeekWithCapacityFor` over nine week offsets; `contractorContext` (`machinery.ts:512-522`) computes `bookedCrewDaysForWeek` for one week only (`machinery.ts:495-510`). `bookContractor` repeats the pattern at `contractor-capacity.ts:403-408` with the requested-week `options`.

**Fix (exact file/symbol):** `src/farmbench/tools/registry/machinery.ts#hire_contractor.invoke` and `src/farmbench/engine/contractor-capacity.ts#bookContractor` — build per-candidate context (`contractorWeekQuote` + per-week `bookedCrewDaysForWeek` + current score) before calling `nextWeekWithCapacityFor`.

**Positive regression scenario:** With a prior booking in week W, the hint points to the first week whose own pool can absorb the crew-days.

**Negative regression scenario:** With a prior booking in the current week, the hint can name a later week that is actually full (or skip a free one).

## C-05 — Night contractor settlement posts full cost with no cash-affordability gate (Medium)

**Evidence:** `src/farmbench/engine/coop-system.ts:1158-1170` posts the booked cost unconditionally, unlike the forfeiture path (`:510-525`) which checks `state.finance.cashCents`. `assertFinance`/`assertNonNegative` (`src/farmbench/engine/state/invariants.ts:1003-1034,1229-1260,1349-1351`) require a safe integer but not non-negative cash.

**Fix (exact file/symbol):** `src/farmbench/engine/coop-system.ts#settleContractorBookings` — mirror `settleBookingForfeiture`: defer the booking and emit an actionable notice when cash is short, or refuse the booking at hire time if cash cannot cover `lockedCostCents`.

**Positive regression scenario:** A booking whose cash was spent elsewhere is deferred with a specific code instead of driving cash negative.

**Negative regression scenario:** Cash falls below zero after the Night posting with no invariant breach and no specific refusal.

## PLANT-06 — `plant` has no 8-week quote block in `buildObservation`, and `get_shared_market` publishes only a drill-specific contract block (Medium)

**Evidence:** `src/farmbench/engine/observe-views.ts:3317-3343` publishes quotes for spraying, combineHarvest, drill and till — no `plant`; `src/farmbench/tools/registry/foundation.ts:716-724` hardcodes `contractor.service = "drill"` in the shared-market `contractor` block, publishing only `contractorCapacity` (one week) for the other services (`:683-715`).

**Fix (exact file/symbol):** `src/farmbench/engine/observe-views.ts#contractorView` and `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` — publish a `plant` quote block and parameterise the `contractor` block by requested service.

**Positive regression scenario:** An agent can read `plant` 8-week quotes and booked share from both observation and `get_shared_market`.

**Negative regression scenario:** An agent must call `get_contractor_market` to see `plant` capacity because the compact observation omits it.

## C-02 — The prompt-named `nextWeekWithCapacity` is not the live 9-week scan for this service (Low)

**Evidence:** Callers searched across `src/farmbench/**`: `src/farmbench/engine/contractor-capacity.ts:216-227`. It is called only by `src/farmbench/engine/observe-views.ts:3252` (combine harvest). Booking uses `nextWeekWithCapacityFor` (`contractor-capacity.ts:238-260`, called at `:403-408` and `machinery.ts:2284-2289`).

**Fix (exact file/symbol):** Either retire the prompt/doc claim or route the booking hint through `nextWeekWithCapacity` where only a percentage is available; keep `nextWeekWithCapacityFor` for physical crew-day guarantees.

**Positive regression scenario:** A document naming `nextWeekWithCapacity` matches the live booking path.

**Negative regression scenario:** A reader follows the documented helper and finds no caller on the service booking path.

## C-04 — Published label / peak-week drift between engine, tool registry and design doc (Low)

**Evidence:** Engine label `Custom tillage`/`Custom planting`/`Custom drilling` at `contractor-capacity.ts:44-57` vs tool label `Tillage`/`Planting`/`Drilling` at `machinery.ts:429-440`; `src/farmbench/lat.md/machinery-labor.md:69` publishes peak 6 for till/plant/drill while `PEAK_WEEK.till = 5` (`contractor-capacity.ts:80`).

**Fix (exact file/symbol):** `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICE_LABELS` and `lat.md/machinery-labor.md#Contractor capacity` — align labels and the till peak with `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`.

**Positive regression scenario:** Discovery displays the same label and peak in both read tools and the docs.

**Negative regression scenario:** An agent reconciling two readouts sees two labels and a wrong peak week.

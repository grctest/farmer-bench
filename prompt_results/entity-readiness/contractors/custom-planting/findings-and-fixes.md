# Findings and fixes — Custom planting (re-run 2026-11-28)

Source-first re-audit. Every listed gap was re-verified against current `src/`; resolved items are marked **NOW-FIXED** and must not be reported as open.
Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/exploitable/compliance gap), Medium (partial mechanic/hidden state/material friction), Low (localized drift).

| ID | Severity | Status |
|---|---|---|
| C-01 | Medium | OPEN |
| C-03 | Medium | OPEN |
| C-05 | Medium | NOW-FIXED |
| H-01 | Medium | OPEN |
| C-02 | Low | OPEN |
| C-04 | Low | OPEN |
| PLANT-06 | Medium | OPEN |

## C-01 — `get_machinery_status` publishes only one week of the nine-week quote table (Medium, OPEN)

**Evidence:** `src/farmbench/tools/registry/machinery.ts#contractorMarketView` builds nine weeks (`:543-593`), but `getMachineryStatusToolEntry.invoke` maps only `row.weeks[0]` into the `contractor.quotes` array (`:727-732`). The full nine-week rows are reachable only via `get_contractor_market` (`:1992-1999`). **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/tools/registry/machinery.ts#getMachineryStatusToolEntry.invoke` — publish `row.weeks` (slice to the documented eight if that is the contract) and keep `nextAvailableWeek` alongside each row.

**Positive regression scenario:** A reader of `get_machinery_status` sees an 8/9-week series with a matching `nextAvailableWeek` for the service.

**Negative regression scenario:** A reader sees a single week and cannot plan a booking window from that tool alone.

## C-03 — next-available-week hint reuses one week's capacity context for every candidate week (Medium, OPEN)

**Evidence:** `machinery.ts:2320-2333` builds nine candidate quotes but passes `contractorContext(state, service, currentWeek)` to `nextWeekWithCapacityFor` for all offsets; `bookContractor` repeats the pattern with the requested-week `options` (`contractor-capacity.ts:400-408`). The quote table itself now builds per-week context (`machinery.ts:550-561`) — that half is fixed. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/tools/registry/machinery.ts#hire_contractor.invoke` and `src/farmbench/engine/contractor-capacity.ts#bookContractor` — build per-candidate context (per-week `bookedCrewDaysForWeek` plus current score) before calling `nextWeekWithCapacityFor`.

**Positive regression scenario:** With a prior booking in week W, the hint points to the first week whose own pool can absorb the crew-days.

**Negative regression scenario:** With a prior booking in the current week, the hint can name a later week that is actually full or skip a free one.

## C-05 — Night contractor settlement posts full cost with no cash-affordability gate (RESOLVED) (Medium, NOW-FIXED)

**Evidence:** The stale claim (unconditional posting at `coop-system.ts:1158-1170`) is no longer true: `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` now defers up to three nights with `CONTRACTOR_BOOKING_DEFERRED` when `cashCents < costCents` (`:964-994`), expires after the deferral cap with a 25% forfeiture and -3 standing (`:910-935`), and only posts the ledger entry after the gate (`:1158-1170`). Immediate hire also checks cash (`machinery.ts:2556-2564`). **source-verified; fixed after the 2026-11-27 audit.**

**Fix (exact file/symbol):** No source change required. Keep the deferral/forfeiture branch covered by regression tests so it is not removed.

**Positive regression scenario:** A booking whose cash was spent elsewhere is deferred with `CONTRACTOR_BOOKING_DEFERRED`, then forfeited with a specific notice if still unaffordable.

**Negative regression scenario:** Cash goes negative at Night with no invariant breach and no specific refusal (would be a regression).

## H-01 — `hire_contractor` has no `externalLaborAllowed` availability gate (Medium, OPEN)

**Evidence:** `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry` (`:2015-2024`) declares no `available` predicate, while `externalLaborAllowed` gates `hire_worker` (`tools/registry/labor.ts:315`) and `assign_task` (`:1085-1087`). The predicate is `state.runConfig?.allowExternalLabor !== false` (`engine/labour-management.ts#externalLaborAllowed:154-156`), so a run that disallows external labour can still invoke `hire_contractor`. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry` — add `available: (state) => externalLaborAllowed(state)` and import the helper from `../../engine/labour-management.ts`.

**Positive regression scenario:** With `allowExternalLabor: false`, `availableToolsForState` omits `hire_contractor` and a direct call is refused with a specific code.

**Negative regression scenario:** With external labour disallowed, the tool remains advertised and can still book a paid crew.

## C-02 — prompt-named `nextWeekWithCapacity` is not the live booking scan (Low, OPEN)

**Evidence:** Exhaustive search finds only `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` (`:216-227`) and its single caller `src/farmbench/engine/observe-views.ts` (`:3306`, combine harvest). Hiring uses `nextWeekWithCapacityFor` (`contractor-capacity.ts:238-260`, called at `:403-408` and `machinery.ts:2328-2332`). **source-verified.**

**Fix (exact file/symbol):** Retire the prompt/doc claim or route the booking hint through `nextWeekWithCapacity` where only a percentage exists; keep `nextWeekWithCapacityFor` for physical crew-day guarantees.

**Positive regression scenario:** Documentation naming the helper matches the live booking path.

**Negative regression scenario:** A reader follows the named helper and finds no caller on the service's booking path.

## C-04 — label and peak-week drift across engine, tool registry and design doc (Low, OPEN)

**Evidence:** Engine labels `Custom tillage`/`Custom planting`/`Custom drilling` (`contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS:44-57`) vs tool labels `Tillage`/`Planting`/`Drilling` (`machinery.ts#CONTRACTOR_SERVICE_LABELS:430-440`); `lat.md/machinery-labor.md:69` still publishes peak 6 for till while `PEAK_WEEK.till = 5` (`contractor-capacity.ts:80`). **source-verified.**

**Fix (exact file/symbol):** Align `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICE_LABELS` and `lat.md/machinery-labor.md#Contractor capacity` with `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`.

**Positive regression scenario:** Discovery displays the same label and peak in both read tools and the docs.

**Negative regression scenario:** An agent reconciling two readouts sees two labels and a wrong peak week.

## PLANT-06 — `plant` has no quote block in `buildObservation`; shared market hardcodes `drill` (Medium, OPEN)

**Evidence:** `src/farmbench/engine/observe-views.ts#contractorView` publishes quotes for spraying, combineHarvest, drill and till only (`:3371-3397`) — no `plant`. `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` hardcodes `contractor.service = 'drill'` and publishes only that service's eight-week block (`:692-769`), while `contractorCapacity` covers other services one week each (`:729-761`). **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/engine/observe-views.ts#contractorView` and `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` — add a `plant` quote block and parameterise the `contractor` block by requested service.

**Positive regression scenario:** An agent reads `plant` eight-week quotes and booked share from both observation and `get_shared_market`.

**Negative regression scenario:** The agent must call `get_contractor_market` to see `plant` capacity because both compact surfaces omit it.

# Stage 1 — Orientation

This stage covers the reads an agent uses before selling any field work: contractor rate, community, reputation, machinery status, profit levers, and whether capacity/quotes/deadlines are visible. Intent is documented in `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/community-welfare.md`, `lat.md/tool-catalog.md#Info, compliance, and systems`, and `lat.md/tools.md#Observations`.

## Intended behavior

- `get_contractor_rate` should price a job; `contractorQuotedRateCents` and `contractorPoolCrewDays` publish the regional rate/capacity curve (`lat.md/machinery-labor.md#Contractor capacity`, `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`:229).
- `get_community` / `get_reputation` should expose neighbour standing and counterparty trust that shape future quotes (`lat.md/community-welfare.md#Community standing`, `#Counterparty reputation`).
- `get_machinery_status` and `get_profit_levers` should tell the agent what kit it has and which service levers are available (`lat.md/tool-catalog.md#Machinery and labor`, `#Info, compliance, and systems`).
- `buildObservation` should surface quotes, capacity and deadlines without leaking hidden truth (`lat.md/tools.md#Observations`).

## What works now

- All five named tools are registered and reachable: `get_contractor_rate` (`src/farmbench/tools/registry/markets.ts#get_contractor_rate`:720), `get_community`, `get_reputation` (`src/farmbench/tools/registry/community.ts`), `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts#get_machinery_status`:143) and `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`:17). `listTools()` confirms each; dispatcher filtering is `src/farmbench/tools/registry.ts#availableToolsForState`:471, imported by `src/farmbench/runner/dispatcher.ts`:60,484.
- Contractor quotes are now genuinely exposed. A new `get_contractor_market` tool (`src/farmbench/tools/registry/machinery.ts#get_contractor_market`:758) returns eight weeks of `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents` and `nextWeekWithCapacity` for all nine services, plus the current `contractorScore` and `cancellationPct`. `get_machinery_status` now embeds a `contractor` block with the same quotes adjusted for reputation/bookings (lines 149-179). `get_competitors` also returns a live `contractorCapacity` array (probe: `till` week 0 pool 26, booked 4, remaining 84.6%).
- `buildObservation` publishes a `contractor` block with open bookings and `npcContractorCapacityPct` (`src/farmbench/engine/observe.ts`:1122-1130, included in the returned observation at :1208; interface field at :532). This closes the v1/v2 observation gap (F5).
- `get_profit_levers` now lists the service enterprise: `custom_work` → `record_ancillary_income` and `custom_capacity` → `hire_contractor` (`src/farmbench/engine/profit-opportunities.ts`:271-280), visible when the ancillary seam is active (`:470-472`). Probe: `CUSTOM LEVERS [ "custom_work", "custom_capacity" ]` (F10 FIXED).
- `get_community` (seed 1) shows seven neighbours with standing 50; `get_reputation` shows `contractor`, `coop`, `elevator`, `landlord` and per-neighbour counterparties at neutral 50.

## What is broken or missing now

- **`get_contractor_rate` is still a caller-fed calculator, not a market read.** It takes `baseCents` and `remainingCapacityPct` from the agent and returns only `rateCents` (probe: `{baseCents:2500, remainingCapacityPct:50}` → `3438`). Its description is simply "Return contractor rate." The real market now lives in `get_contractor_market`; leaving the thin calculator registered risks an agent believing it queried supply (F5 residual, Low).
- **`get_contractor_market` quotes are unadjusted while the booking path is adjusted.** The tool returns raw `contractorWeekQuote` values (machinery.ts:769-782), whereas `get_machinery_status` (machinery.ts:154-164) and `bookContractor` (`contractor-capacity.ts#contractorAdjustedRemainingPct`:327) apply `applyContractorBookings` and `reputationAdjustedContractorCapacityPct`. After a booking, the agent can see one capacity in `get_contractor_market` and a smaller one at booking time (NEW-2, Medium).
- **`npcContractorCapacityPct` is 0 on the plain opening.** The observation and `get_competitors` report it from `competitorArenaSummary(state.competitors)` (`observe.ts`:1129), but the seed-1 standard opening has an empty competitor arena (`competitorCount: 0`). The capacity numbers themselves are still seeded by `contractorBookedShare`, so this is informational rather than a dead market (N2, PARTIAL).
- **No custom-hire observation before first use.** `visibleProfitOpportunities` gates `custom_work`/`custom_capacity` relevance on `extended['ancillary'] !== undefined` (profit-opportunities.ts:407,470-472), so at season start the four-slot opportunity window in `buildObservation` does not advertise the service enterprise until after the first ancillary call.

## Exact fixes

1. Change `get_contractor_rate`'s description to "calculator for a rate you already have a base and remaining-capacity figure for; use `get_contractor_market` for live supply" and link it from the tool data (markets.ts:723-724).
2. Have `get_contractor_market` return adjusted quotes by calling `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))`, matching `get_machinery_status` and the booking path (machinery.ts:769-782; reuse `contractorContext` at :80-89).
3. Either seed the competitor arena on the standard/custom-hire opening or drop the `npcContractorCapacityPct` field from `get_competitors`/observation when the arena is empty (N2).
4. Make the custom-hire levers relevant from season start (e.g. always include `custom_work` when a machine exists) so the observation `opportunities` slice can advertise them before the first ancillary call.

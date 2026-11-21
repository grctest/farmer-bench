# Stage 1 — Orientation

**Question:** can the agent, using only the public tool surface, discover the contractor market, its own capacity, its standing, and the revenue levers available to a custom-hire service business?

## Intended behavior (design docs)

- `lat.md/machinery-labor.md#Contractor capacity` says custom work is "capacity-bounded and priced" via `bookContractor`, `contractorPoolCrewDays`, `contractorQuotedRateCents`, `applyContractorBookings`, `cancellationPenaltyCents` and `reputationAdjustedContractorCapacityPct`. The comment on `contractorWeekQuote` (`src/farmbench/engine/contractor-capacity.ts:223-228`) states every field is "agent-visible through the Morning briefing; nothing about the underlying seed is exposed."
- `lat.md/tool-catalog.md#Info, compliance, and systems` lists `get_profit_levers` as the discovery tool, and `lat.md/tool-catalog.md#Machinery and labor` lists the machinery group.
- `lat.md/scheduler.md#Capacity` and `lat.md/scheduler.md#Crew capacity caveat` require capacity to be state-derived and reported by `get_action_capacity`.

## What works now (seed 1)

All five named tools are registered, phase-unrestricted (`phase: '*'`), and reachable from a fresh session:

- `get_community` (`src/farmbench/tools/registry/community.ts#get_community`, line 105) returns seven neighbours at standing 50 / neutral, zero complaints.
- `get_reputation` (`community.ts`:65) returns 16 counterparties including `contractor` (score 50) plus the community report; a `counterpartyId` argument narrows to one record.
- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts`:98) returns ten delivered machines with condition, hours, service-due and grounding fields.
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts#get_action_capacity`:99) now calls `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`:49), reporting state-derived crew=2, machines=10, queue depth and owner status. This is the v1 "state-derived capacity" gap, now **FIXED**.
- `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts#get_profit_levers`:17) returns the lever catalog; its `focus` argument is now expressible through fallback schemas (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`:84).
- `get_contractor_rate` (`src/farmbench/tools/registry/markets.ts`:708) returns a rate for whatever `baseCents`/`remainingCapacityPct` the caller supplies (seed 1 `{3500,50}` → `rateCents: 4813`).

## What is broken or missing now

1. **`get_contractor_rate` cannot quote the real market (F5, still open).** It calls `contractorRate` (`src/farmbench/engine/commercial-helpers.ts#contractorRate`) on caller-supplied `baseCents`/`remainingCapacityPct` (`markets.ts`:713-720). The seeded market state — pool crew-days, NPC-booked share, remaining %, published rate and regional index — is computed by `contractorWeekQuote` (`contractor-capacity.ts`:229) but is never called by any read tool. The description is still just "Return contractor rate." (`markets.ts`:712), so the agent must guess both numbers.
2. **No read-only contractor market tool (F5, still open).** Probe of `availableTools` on seed 1: `get_contractor_market`, `post_custom_offer`, `accept_custom_job`, `quote_custom_job` are all **ABSENT**. `contractorWeekQuote` is now only called inside `hire_contractor` to populate `remainingCapacityPct` in the *booking result* (`machinery.ts`:907), i.e. after the agent has already committed, so it cannot support comparison-shopping.
3. **The briefing carries no contractor/custom-work view (F5, still open).** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`:488) exposes fields, herds, work orders, alerts, deadlines, payables, postings and `opportunities` (`observe.ts`:834-869), but no `contractor`, `customWork` or ancillary-cap block. The "published regional index rises before the 0% cliff" contract in `lat.md/machinery-labor.md#Contractor capacity` is invisible. Near-term `contractor_booking` deadlines do surface via `state.scheduled` (`observe.ts`:719-722) within the 3-day horizon; named 60-day deadlines (`observe.ts`:723-727, 1270+) cover contracts/insurance/certification/lease/compliance, not contractor capacity.
4. **`get_competitors` cannot help (N2, NEW).** Its description promises "shared labour/contractor capacity" (`src/farmbench/tools/registry/advanced-systems.ts`:1613), but on the seed-1 opening it returns `npcContractorCapacityPct: 0`, `competitorCount: 0` (the `competitors` seam is empty), so it exposes none of the contractor market.
5. **`get_profit_levers` is blind to this enterprise (F10, still open).** `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`:15) now has 21 levers (value-added, forage, perennial, automation, etc. were added) but still none for `hire_contractor`, `record_ancillary_income`, `refuel`, `manage_shop` or `buy_machine`. A custom-hire agent following the discovery tool is steered entirely toward crops, herds and capital enterprises. The `focus` fallback gap noted in v1 is **FIXED** (`input-schema-fallbacks.ts`:84).
6. **Reputation is read but not consequential here (F6, still open).** `contractor` score 50 is visible, but `reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts`:354) has no callers (`grep` finds it only in public barrels). It cannot change any quote or capacity.
7. **Orientation cannot reveal sell-side demand (F2/F9, still open).** No tool lists neighbour requests for custom work; `get_community` shows neighbours and standing only.

## Exact fixes

- Add a read-only `get_contractor_market` tool that returns `contractorWeekQuote(seed, service, weekIndex)` and `nextWeekWithCapacity` for each `ContractorService` over the next 8 weeks, and wire the same payload into `buildObservation` as a compact `contractor` view (F5).
- Update `get_contractor_rate`'s description to say it is a calculator; either add a real quote tool or remove it from the orientation path (F5).
- Add custom-hire levers to `PROFIT_OPPORTUNITIES`: `custom_work` → `record_ancillary_income`, `custom_hire_capacity` → `hire_contractor`, `fuel` → `refuel`, `shop` → `manage_shop` (F10).
- Seed the competitor arena or drop the "shared contractor capacity" claim from `get_competitors` (N2).
- Thread the `contractor` reputation score into the market quote via `reputationAdjustedContractorCapacityPct` (F6).
- Once a sell-side offer seam exists, surface open offers and deadlines in `get_community` / `buildObservation` (F2).

# Stage 1 — Orientation

## Question

Before it commits capacity, does the agent see the shared crew-day pool, the booked share, the weekly quote, the cancellation penalty, and the enabling booking tools?

## Intended contract (docs)

`lat.md/machinery-labor.md#Contractor capacity` (lines 43–47) says `bookContractor` reserves crew days against `contractorPoolCrewDays`, `contractorQuotedRateCents` quotes the job, `applyContractorBookings` posts it, and `cancellationPenaltyCents` charges late cancellation. `lat.md/tools.md#Tool registry` / `#Observations` say the registry declares what exists and `buildObservation` projects farm truth into one agent view. `lat.md/tool-catalog.md#Machinery and labor` (31–35) places `machineryToolEntries` in the registry; `lat.md/tool-domains.md#Registry groups` (7–11) describes the assembled, canonical registry.

## What works

- The public tool surface is discoverable. The `--seed 1` dispatcher probe listed exactly `get_contractor_rate`, `get_contractor_market`, `hire_contractor`, and `cancel_contractor_booking` as contractor-named tools; `get_machinery_status` is also present and returns a `contractor` block.
- `get_contractor_market` and `get_machinery_status` returned `OK` before any booking, and `get_contractor_market` published `cancellationPct: 0.25` and `contractorScore: 50` (probe 2). The tool description names the eight weeks of capacity and the "next week with room".
- The observation builder does publish a `contractor` key (probe 3), so a text-only agent can see that contractor bookings exist as a concept.

## What is broken or missing for an AI agent

- **The status view does not surface the pool or the quote.** `src/farmbench/engine/observe.ts#buildObservation:1150-1162` publishes only `contractor.bookings` (id, dueDay, dueYearIndex, amountCents) and `contractor.npcContractorCapacityPct`. Probe 3 at seed 1 day 1 returned `{bookings: [], npcContractorCapacityPct: 0}`. There is no `poolCrewDays`, no per-week `bookedCrewDays`/`remainingCapacityPct`, no `quotedRateCents`, and no penalty field anywhere in the 32-key observation.
- **No enabling hint.** Unlike the `crewHint → hire_worker` path described in `lat.md/machinery-labor.md#Labor`, the observation never names `hire_contractor`. `src/farmbench/engine/profit-opportunities.ts:297-299` defines a `hire_contractor` opportunity, but probe 3's `opportunities` list contained no contractor entry at day 1, so the agent is not told that capacity is bookable before it would need it.
- **The published market quote is decloakable only by a second tool call.** `get_machinery_status` reports one quote per service for the *current* week plus a `nextAvailableWeek`; the eight-week view lives in `get_contractor_market`. Nothing in the observation tells the agent which of the two disagree (see stage 2).
- **Documentation does not state the invariant.** No `lat.md` page says "contractor bookings across enterprises draw from one shared weekly crew-day pool" or "the cancellation penalty is one uniform rate"; the 25% term appears only in source doc-comments and tool descriptions, and the prompt's third anchor `lat.md/compliance-trade.md#Specialty contracts and identity preservation` (43–47) actually covers IP/malting lot discounts.

## Fix

1. Extend `src/farmbench/engine/observe.ts#buildObservation:1150-1162` so `contractor` carries, for the current and next week, `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `cancellationPct`, and the tool name `hire_contractor` (plus `get_contractor_market` for the full eight-week view).
2. Make `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` emit the existing `hire_contractor` opportunity whenever a service week has positive adjusted capacity, so stage-1 orientation includes the enabling tool.
3. Add the shared-pool scope and uniform-penalty rule to `lat.md/machinery-labor.md#Contractor capacity` so the documented contract matches the audited guarantee.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1150-1162`, `#Observation.contractor:535-545`; `src/farmbench/engine/profit-opportunities.ts:297-299`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries:144-221` (order 43, 71.9, 72, 72.5); `src/farmbench/tools/registry/markets.ts:718-739`; `--seed 1` probe fields `orientation.contractorTools`, `orientation.observationKeys`, `orientation.observationMentionsContractor`, `probe3.observationContractor`, `probe3.observationOpportunities`.

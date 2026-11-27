# Stage 1 — Orientation

## Question

Before acting, does the agent see the active-domain set, each domain's opportunity entries, and the enabling tools gated by those domains?

## Intended contract (docs)

`lat.md/state-model.md#Active domains` (lines 31–35) says domains activate from state presence via `activeDomains`/`hasDomain`, and `domainCapabilityMap` reports capabilities. `lat.md/tools.md#Observations` (lines 19–24) says `buildObservation` publishes a bounded `opportunities` list whose entries carry `tool`, `label` and `requires` so a text-only agent can act. `lat.md/tools.md#Tool registry` (lines 7–11) says `availableToolsForState` filters by phase and farm state. Together these promise that an agent can tell which domains are live and what each enables.

## What works

- `buildObservation` is live and publishes both views. `src/farmbench/engine/observe.ts#buildObservation:1120` recomputes `visibleProfitOpportunities(state)` every observation; line 1223 publishes `domains: activeDomains(state)`. The seed-1 probe shows `obsDomains` equals `activeDomains` at every activation step (`['farm','livestock','apiary','bees','machinery','storage','aquaculture']` at the end), so the active set is **not frozen**.
- `get_profit_levers` is a live read-only tool (`src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:17-40`, invoke at line 27) that calls the same `visibleProfitOpportunities`; the probe returned `leversOk: true` with 38 lever ids.
- Domain-gated tools are genuinely filtered: `src/farmbench/tools/registry.ts#availableToolsForState:474-493` drops tools whose `prerequisite` fails `hasDomain`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1065-1084` rejects a gated call with `TOOL_NOT_AVAILABLE` and an `activeDomains` list plus `enablingTool: 'buy_livestock'` for livestock. The probe enumerated 12 `prerequisite:'livestock'` tools visible on the opening farm.
- `src/farmbench/engine/observe.ts#buildObservation:1987-1995` surfaces a high-severity alert when a domain is *enabled but not configured* (the only use of `domainCapabilityMap` in observations).

## What is broken or missing for an AI agent

- **No coverage status in the observation.** The seed-1 probe's sorted observation keys are `activity, alerts, allowExternalLabor, capacity, cashCents, cashFlow, contractor, crewHint, crewHired, date, day, deadlines, domains, fieldCount, fields, finance, herds, marketReport, noticeCount, notices, opportunities, pendingInputs, phase, readiness, reputation, rumours, tax, tick, workOrderCount, workOrderIds, workOrders, yearIndex`. `observationHasNightStatus: false`: there is no field reporting which domains have a validator, an opportunity or a night effect. A domain with zero coverage looks identical to a fully covered one.
- **`get_profit_levers` is ungated by domain.** It returns every currently *available* lever with no relevance ordering; the observation's top-8 slice is the only ranked view, so the agent must infer coverage from a truncated list (see stage 4).
- **The domain vocabulary is only a string list.** `activeDomains` emits `bees` and `apiary` together (`src/farmbench/engine/active-domains.ts:16-18`) but no per-domain capability detail in `domains` itself.

## Fix

1. Extend `src/farmbench/engine/observe.ts#buildObservation` with a compact `domainCoverage` view: for each `activeDomains` entry, include `validator` (bool), `opportunityIds` (from `visibleProfitOpportunities` filtered to the domain), and `nightEffect` (bool derived from `AUTOMATION_ASSET_KINDS`/`AUTOMATION_RULE_KINDS` coverage).
2. Add a read-only `get_domain_coverage` tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that returns the same struct, so a native tool-caller can query it without parsing the prompt.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1120,1215-1223,1987-1995`, `#MAX_OBSERVED_OPPORTUNITIES:44-45`; `src/farmbench/tools/registry/profit-levers.ts:17-40`; `src/farmbench/tools/registry.ts#availableToolsForState:474-493`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1065-1084`; `src/farmbench/engine/active-domains.ts#activeDomains:11-35`; probe `probe-activation.json` (`obsDomains`, `obsTop8`, `prereqTools`) and `probe-manure-observe.json` (`observationKeys`, `observationHasNightStatus`).

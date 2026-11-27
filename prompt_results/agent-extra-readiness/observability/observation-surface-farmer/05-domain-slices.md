# Stage 5 — Domain slices

## Question

Do all active domains have an observation slice, or do some never appear? Do opportunities rotate to newly active enterprises?

## Intended contract (docs)

`lat.md/state-model.md#Active domains` says optional enterprises activate from state presence via `activeDomains`/`hasDomain`, and `domainCapabilityMap` reports capabilities. `lat.md/tools.md#Observations` says the observation carries `domains` plus a bounded `opportunities` list so a text-only agent can act, and `lat.md/agent-readiness.md#Agent readiness audits` notes the four-item opportunity slice historically never rotated to newly active domains.

## What works

- `Observation.domains` is a live projection of `activeDomains(state)` (`src/farmbench/engine/observe.ts#buildObservation:1223`, `src/farmbench/engine/active-domains.ts#activeDomains:11-35`). Probe1: `domains=[farm,livestock,machinery,storage]`, identical to the direct `activeDomains(run.state)` call.
- `domainCapabilityMap` feeds `enterpriseAlerts` for enabled-but-unconfigured domains (`src/farmbench/engine/observe.ts#enterpriseAlerts:1987-1995`), so a misconfigured domain is at least alerted.
- Opportunities do rotate: `visibleProfitOpportunities` ranks catalog entries by state-derived relevance and availability (`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526-540`), and probe4b observed **9 distinct** opportunity ids over the year (`bootstrap_herd`, `crop`, `health`, `herd`, `livestock_processing`, `poultry`, `precision`, `soil_test`, `tax`) with a max of 8 per view — so the historical "never rotates" gap is closed. Each entry carries `tool`, `label`, `requires` (`src/farmbench/engine/observe.ts#OpportunityObservation:434-440`, returned at 1215-1222).

## What is broken or missing for an AI agent

- **`storage` is an active domain with no observation slice.** Probe1's `observationKeys` contains no `inventory`, `lots`, `storage`, `structures` or `parcel` field, yet `domains` names `storage`. The agent sees a domain it cannot inspect without guessing `get_inventory` / `get_financial_report`. Likewise `machinery` is named but represented only by `capacity.machineSlots` / `crewSlots`, not by machine condition or fuel.
- **Opportunity cap disagrees with the published contract.** `lat.md/tools.md#Observations:25` says "a bounded `opportunities` list (up to four)", but `src/farmbench/engine/observe.ts#buildObservation` uses `MAX_OBSERVED_OPPORTUNITIES = 8` (line 45, applied at 1216) and probe1/probe4b both observed exactly 8. The agent-visible count is double the documented one.
- With seed 1 the domain set never changes across the whole year (probe4b `domainSets=["farm,livestock,machinery,storage"]`), so an agent relying on `domains` alone cannot see enterprise expansion opportunities that depend on domains it has not activated.

## Fix

1. Add a `storage` slice (inventory lot ids/products/quantities and structure counts) and a compact `machinery` slice (condition, fuel, grounded) to `src/farmbench/engine/observe.ts#buildObservation`, gated on the corresponding `activeDomains` entries so absent seams stay absent.
2. Reconcile the cap: either set `MAX_OBSERVED_OPPORTUNITIES = 4` in `src/farmbench/engine/observe.ts` or update `lat.md/tools.md#Observations` to say eight; keep `get_profit_levers` and the prompt's priority set (`src/farmbench/providers/prompt.ts#visibleToolNames:165-176`) in sync.
3. In each domain's opportunity/tool response, name the enabling activation tool (e.g. `buy_livestock`, `hire_worker`, `buy_machine`) so a newly active domain is actionable from the slice alone.

## Evidence citations

`src/farmbench/engine/active-domains.ts#activeDomains:11-35`, `#domainCapabilityMap:49-107`; `src/farmbench/engine/observe.ts#buildObservation:1223`, `#OpportunityObservation:434-440`, `#MAX_OBSERVED_OPPORTUNITIES:45`, `#enterpriseAlerts:1987-1995`; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526-540`; seed-1 probe fields `domains`, `activeDomains`, `observationKeys`, `opportunityIds`, `domainSets`; `lat.md/tools.md#Observations:25`.

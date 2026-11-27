# Stage 3 — Active-domain trigger

## Question

Do newly active domains generate new opportunities as the pivot season progresses, and is `activeDomains` the trigger?

## Intended contract (docs)

`lat.md/state-model.md#Active domains` (lines 31–35) says optional enterprises activate from state presence, with `src/farmbench/engine/active-domains.ts#hasDomain`/`#activeDomains` resolving what is live and `#domainCapabilityMap` reporting capabilities. `lat.md/tools.md#Observations` (line 25) implies the opportunity feed is the agent's view of those live domains.

## What works

- Public tools create real state that `activeDomains` reports: with `--seed 1`, `manage_bees {action:'establish'}` returned `ok:true` and changed domains from `[farm, livestock, machinery, storage]` to `[farm, livestock, apiary, bees, machinery, storage]`; `build_fish_pond {fieldId:'F-001',acres:1}` later added `aquaculture` (probe `stage3_4_rotation.trace` / `slice-starvation`).
- The opportunity feed reacts to that new state even though it does not call `activeDomains`: after `manage_bees establish`, `get_profit_levers {focus:'bees'}` goes from 0 to 1 lever and `bees` enters the observation at rank 1; after `buy_livestock {speciesId:'dairy_cow',head:2}`, `dairy` enters at rank 2; after `build_processing_line {kind:'cheese'}`, `value_added_batch` enters at rank 5.
- All four doc-named helpers have live callers: `activeDomains` is called by `src/farmbench/engine/observe.ts#buildObservation:1223`, `src/farmbench/runner/dispatcher.ts`, and `active-domains.ts` itself; `hasDomain` by `dispatcher.ts` and `src/farmbench/tools/registry.ts`; `domainCapabilityMap` and `assertDomainCapabilities` by `observe.ts` and `src/farmbench/engine/facade.ts`. No dead published helper here.

## What is broken or missing for an AI agent

- **The trigger is not `activeDomains`.** `opportunityAvailable`/`opportunityRelevance` use ad-hoc state reads (`state.apiary.length`, `state.livestock.some(...)`, `extended['diversified']`, `extendedSystems?.valueAdded?.lines.length`). After a processing line is built, `value_added_batch` rotates in even though `activeDomains()` has no `valueAdded` domain; after a dairy herd is bought, `dairy` rotates in even though `activeDomains()` has no `dairy` domain. Conversely `storage` is an active domain (from `structures`) with no lever keyed to it. The doc's "active domains" concept and the feed's notion of relevance are two independent derivations that can disagree.
- **A newly active domain is not guaranteed an observable opportunity.** After `build_fish_pond`, `aquaculture` becomes active and the `pond` lever's relevance rises from 0 to 25 (catalog rank 36 → 9), but it still does not appear in the observation's top-8 (probe `slice-starvation`: `afterPond.inTop8: false`, `leversCount: 40`, `pondInLevers: true`).
- **`perennial` never rotates.** `opportunityRelevance` has no `perennial` case, so even a successful orchard leaves it at relevance 0; the seed-1 establishment attempt itself fails `INSUFFICIENT_FUNDS` (40 acres × 1.8M cents > 10M opening cash) — probe `settlement-seed1.perennial_rotation`.

## Fix

1. Make `visibleProfitOpportunities` accept the `activeDomains`/`domainCapabilityMap` result and drive both availability and relevance from it; add the missing enterprise domains (`valueAdded`, `dairy`, `perennial`, `diversified`, `postharvest`, `greenhouse`) to `activeDomains` so the two notions converge.
2. Add explicit relevance cases for `perennial`, `storage`, `forage`, `value_added_line`, `direct_sale`, `pond`, and make the availability predicate check the actual prerequisite (a pond exists, a raw kg lot exists, a saleable lot exists).
3. Ensure a newly activated enterprise gets a relevance strictly above the static prefix so it cannot be crowded out by eight equal-25 static levers.

## Evidence citations

`src/farmbench/engine/active-domains.ts#activeDomains:11-35`, `#domainCapabilityMap:49-107`, `#assertDomainCapabilities:110-118`; `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable:310`, `#opportunityRelevance:410`, `#visibleProfitOpportunities:526`; `src/farmbench/engine/observe.ts#buildObservation:1120,1223`; probe fields `stage3_4_rotation.actions`, `.trace`, `slice-starvation.afterPond`, `settlement-seed1.perennial_rotation`.

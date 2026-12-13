# Stage 4 - Opportunity coverage

Prompt stage 4: trace `visibleProfitOpportunities`; do opportunities for the
new domain appear and refresh in observations?

## What works

- `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:1031-1048`)
  recomputes availability and relevance from the supplied state on every call.
  It is not frozen at session creation: `opportunityAvailable` (`507-660`) and
  `opportunityRelevance` (`772-1010`) both switch on live state.
- Live callers: observation (`observe-views.ts:4679`), the provider prompt
  (`providers/prompt.ts:357`) and `get_profit_levers`
  (`tools/registry/profit-levers.ts:31`).
- Every opportunity id has an availability case and a relevance case; two
  startup assertions (`assertOpportunityAvailabilityCoverage`,
  `assertOpportunityRelevanceCoverage`) make a new lever without a case throw at
  module load (`profit-opportunities.ts:445-475`, `1010-1028`).
- Domain-relevant levers exist and are state-gated: `bees` requires an apiary
  (`557-558`), `pond` requires a field and cash (`610-611`), `herd`/`dairy`/
  `poultry`/`wool` require the matching herd, `bootstrap_machine`/`storage`
  require the relevant state.

## What is broken or missing

1. **AD-04 - no manure-keyed lever.** The manure domain can be active (a filed
   MMP, `active-domains.ts:26`) but no opportunity id mentions manure or an MMP;
   `grep manure profit-opportunities.ts` returns nothing. A domain with no
   opportunity entry violates the prompt's coverage contract.
2. **AD-05 - most levers do not gate on domains.** Only the `livestock`
   prerequisite is consulted by the tool registry
   (`tools/registry.ts:967`, `974`); apiary, machinery, storage, manure and
   aquaculture levers are advertised purely from their own `available`
   predicates. So "domain activation" and "opportunity appears" are
   independent projections that can disagree.
3. **Observation truncates the list.** `selectObservedOpportunities` caps rows
   with persona-critical reservation (`observe.ts:647-667`), so a new domain's
   lever may be available but not displayed; only `get_profit_levers` shows
   the full set.
4. **`visibleValidatedProfitOpportunities` is a pure alias** of
   `visibleProfitOpportunities` (`1050-1056`): the advertised "validated"
   second pass is the same call, so a caller cannot tell whether validation
   happened.

## Fix

- Add a manure opportunity (for example "File or update the MMP",
  `tool: 'file_report'`, requires an AU-threshold herd) so the active manure
  domain appears on this axis (AD-04).
- Either attach `prerequisite` to enterprise tools or stop treating domain
  activation as coverage for them (AD-05).
- Raise or window the observation cap for levers from domains activated in the
  current year.
- Remove the alias or give it a distinct validated behaviour.

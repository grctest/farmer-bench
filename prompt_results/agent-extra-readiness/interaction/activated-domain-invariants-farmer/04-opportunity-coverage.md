# Stage 4 — Opportunity coverage

Persona step: confirm opportunities for a newly active domain appear and refresh in observations.

## Source-verified

`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:771-795` maps `PROFIT_OPPORTUNITIES` through `opportunityAvailable(item, state)` and `opportunityRelevance` on every call, sorts by relevance, validates each advertised tool with `validateRegisteredToolReference`, and drops phantom tools. It is not frozen at session creation. Live callers:
- `src/farmbench/providers/prompt.ts:285` (prompt levers),
- `src/farmbench/engine/observe-views.ts:3092` via `visibleValidatedProfitOpportunities` → `buildObservation` → `selectObservedOpportunities` (cap 8).

Domain-tagged levers exist: `herd`, `health`, `dairy`, `poultry`, `livestock_processing`, `sell_cull` (livestock); `bees`, `pollination_contract` (apiary/bees); `storage` (storage); `digester`, `agritourism` (manure-adjacent); `pond` (aquaculture); `bootstrap_machine` (machinery); `crop`/`forage`/`perennial` (farm).

## What works / what is broken

- **Works**: recomputation is live; opportunity tools are validated; persona-critical slots reserve space (`observe.ts#selectObservedOpportunities:608-625`).
- **Broken**: availability gates are loose. `digester` returns true when `state.livestock.length > 0 || state.fields.length > 0` (`profit-opportunities.ts:481-482`), even with no digester built; `pond` returns true for any field + positive cash (`:510`), even with no ponds; `bootstrap_machine` returns true whenever cash > 0 even if machinery is already active. The agent may be offered a lever whose domain is not actually active/configured.
- **Fix**: tighten `opportunityAvailable` cases: `digester` → `extendedSystems.diversified?.digesters.length > 0`; `pond` → `extendedSystems.aquaculture?.ponds.length > 0`; `bootstrap_machine` → `state.machinery.machines.length === 0`. Mirror the same predicates in `activeDomains` where applicable so "active" and "advertised" agree.

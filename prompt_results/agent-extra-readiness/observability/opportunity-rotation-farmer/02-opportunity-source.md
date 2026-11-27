# Stage 2 — Opportunity source

## Question

How does `visibleProfitOpportunities` build and order the candidate set, and does it publish a fixed slice or a relevance-ranked one?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25) says a bounded opportunities list comes from `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`, the same catalog `get_profit_levers` publishes, and each entry carries `tool`, `label` and `requires`. `lat.md/enterprise-economics.md#Diversified enterprises` (lines 43–47) and the other domain docs describe the enterprises the levers point at.

## What works

- `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307` is a closed 48-entry catalog of `{id,label,tool,requires}` (probe: `catalog_levers: 48`).
- `#opportunityAvailable:310-407` filters by state presence (livestock, apiary, inventory, insurance, cash, fields, etc.). At seed-1 opening, 37 of 48 levers are available (probe `stage2_source.visible_now`).
- `#opportunityRelevance:410-523` assigns state-derived weights (e.g. `bees` 35, `dairy`/`poultry` 31, `crop` 30, newly active enterprises 25, static levers 6, default 0). `visibleProfitOpportunities:526-540` maps each entry to `{item,index,relevance}`, filters, then sorts by `relevance DESC, index ASC`. This is a genuine ranking, not a catalog prefix.
- Both live callers consume the same ranked output: `src/farmbench/engine/observe.ts#buildObservation:1120` and `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:27` — the probe's `observation_top` and `levers_first_12` are identical for the first eight ids. `src/farmbench/providers/prompt.ts#visibleToolNames:171` is a third caller.
- `get_profit_levers` honours `focus` via `stringArg`, and `input-schema-fallbacks` exposes it; the probe's `focus_bees_before: 0` confirms the filter.

## What is broken or missing for an AI agent

- The relevance/availability predicates are hand-written per lever rather than derived from `src/farmbench/engine/active-domains.ts#activeDomains` (see [stage 3](03-active-domain-trigger.md) and findings F2/F3). Several `available` checks do not test the prerequisite they name: `direct_sale` only checks `state.inventory.length>0`, `pond` only checks `fields.length>0 && cash>0`, and `value_added_batch` only checks `lines.length>0`.
- The ordering is only partially state-aware: levers with no `opportunityRelevance` case fall through to 0 and can never outrank the static prefix.

## Fix

1. Derive `opportunityAvailable`/`opportunityRelevance` from a single enterprise-domain descriptor shared with `activeDomains`, so "available" and "relevant" cannot drift from the named prerequisite.
2. Give every catalog lever an explicit relevance case (including `perennial`, `storage`, `forage`, `value_added_line`), or expose a default that reflects whether the enterprise is actually present.

## Evidence citations

`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307`, `#opportunityAvailable:310-407`, `#opportunityRelevance:410-523`, `#visibleProfitOpportunities:526-540`; `src/farmbench/engine/observe.ts#buildObservation:1120`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:24-40`; `src/farmbench/providers/prompt.ts#visibleToolNames:171`; probe fields `stage2_source.catalog_levers`, `.visible_now`, `.observation_top`, `.levers_first_12`, `.focus_bees_before`.

# Stage 1 - Tool exposure

## Contract

The observe tool must be registered, routed and callable in a fixed-seed run,
and `get_profit_levers` should publish the full validated lever list.

## What works (source-verified)

- `get_observation` is registered at `phase: '*'` in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (entry line
  315), assembled at `tools/registry.ts:85,134`, provider-visible
  (`#providerVisibleTools:986-989`) and read-only via the `get_` rule
  (`tools/registry-types.ts#isReadOnlyTool:128-131`).
- `get_profit_levers` is implemented in
  `tools/registry/profit-levers.ts`; its handler calls
  `fullOpportunityReport(state)` (line 34), which maps every
  `PROFIT_OPPORTUNITIES` entry with availability and persona flags
  (`engine/observe.ts#fullOpportunityReport:679-699`).
- The observation's `opportunities` slice is produced by `buildObservation`
  (`engine/observe.ts:3641-3655`) from the same `visibleProfitOpportunities`
  authority used by the prompt tool-name curation
  (`providers/prompt.ts:357`).

## What is broken or missing

- The `get_observation` description/schema does not mention the opportunity
  slice or its cap (see the observation-surface audit F-10).
- The inline observation in the provider loop is built without the run seed
  (`providers/prompt.ts:520`), so any seed-dependent relevance input would be
  wrong there; opportunity relevance itself reads state, not seed
  (`profit-opportunities.ts:748-960`), so this does not change the lever set,
  but it is the same projection inconsistency.

## Evidence

| Claim | Source |
| --- | --- |
| Observe tool registered | `tools/registry/observe.ts:311-360`; `tools/registry.ts:85,134` |
| Full lever tool | `tools/registry/profit-levers.ts:34`; `observe.ts:679-699` |
| Slice source | `observe.ts:3641-3655`; `prompt.ts:357` |

Runtime callability: **not re-probed**.

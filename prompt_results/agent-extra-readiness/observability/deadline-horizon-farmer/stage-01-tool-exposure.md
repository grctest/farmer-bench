# Stage 1 - Tool exposure

## Contract

The observe tool must be registered, routed and callable in a fixed-seed run,
and the deadline slice must reach the agent through it.

## What works (source-verified)

- `get_observation` is registered at `phase: '*'` in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (entry line
  315), assembled at `tools/registry.ts:85,134`, provider-visible
  (`#providerVisibleTools:986-989`) and read-only by the `get_` rule
  (`tools/registry-types.ts#isReadOnlyTool:128-131`).
- `get_upcoming_obligations` (registry/finance.ts:1056,1116) shares the same
  `upcomingObligationItems` authority as the observation's `cashFlow`.
- The observation handler builds the full view including `deadlines`
  (`engine/observe.ts:3688-3691,3973`) through
  `engine/observe-views.ts#buildObservationTail:4462-4492`.

## What is broken or missing

- The `get_observation` description/schema does not mention deadlines or their
  two horizons (see the observation-surface audit F-10).
- The inline provider observation is seedless (`providers/prompt.ts:520`);
  the deadline slice is state-backed, but cold-exposure notice temperatures in
  the same view use neutral defaults (`observe-views.ts:4499-4502`).

## Evidence

| Claim | Source |
| --- | --- |
| Observe tool registered | `tools/registry/observe.ts:311-360`; `tools/registry.ts:85,134` |
| Obligations tool shares source | `tools/registry/finance.ts:1056,1116` |
| Deadline slice reaches Observation | `observe.ts:3688-3691,3973` |

Runtime callability: **not re-probed**.

# Stage 1 - Tool exposure

## Contract

The observe tool must be registered, routed and callable in a fixed-seed run so
the merged alert list reaches the agent.

## What works (source-verified)

- `get_observation` is registered at `phase: '*'` in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (entry line
  315), assembled at `tools/registry.ts:85,134`, provider-visible
  (`#providerVisibleTools:986-989`) and read-only via the `get_` rule
  (`tools/registry-types.ts#isReadOnlyTool:128-131`).
- The handler builds the full observation (`tools/registry/observe.ts:337`),
  which includes `alerts` from `buildObservation`
  (`engine/observe.ts:3964-3972`).
- The dispatcher passes the run seed into tool context
  (`runner/dispatcher.ts:630,1464`), so a `get_observation` call sees seeded
  alert feeds.

## What is broken or missing

- The inline provider observation does not get the seed
  (`providers/prompt.ts:520`), so seed-dependent alert feeds in the prompt
  differ from the tool result (A-04).
- The tool description/schema does not mention the alert slice or its bounds
  (observation-surface audit F-10).

## Evidence

| Claim | Source |
| --- | --- |
| Observe tool registered | `tools/registry/observe.ts:311-360`; `tools/registry.ts:85,134` |
| Alerts in observation | `engine/observe.ts:3964-3972` |
| Seed in tool context | `runner/dispatcher.ts:630,1464` |

Runtime callability: **not re-probed**.

# Stage 1 - Orientation: does the agent see domains and activation tools before acting?

## Design intent

`lat.md/state-model.md#Active domains` says active domains are resolved from state
presence and that a capability map distinguishes intentionally absent state from
misconfigured state. The agent should be able to see the current domain set and the
enterprise activations available to it before it commits.

## What the code does

- Every tool envelope carries `availableTools` (`src/farmbench/runner/dispatcher.ts`,
  `ToolEnvelopeBase`), built by `availableToolsForSession` ->
  `availableToolsForState` (`src/farmbench/tools/registry.ts:955`).
- `get_observation` returns the full `Observation` (`src/farmbench/engine/observe.ts:2256`),
  including `domains: activeDomains(state)` and
  `capabilities: domainCapabilityMap(state)` (`observe.ts:3668-3669`).
- Enterprise activation tools carry no prerequisite gate:
  `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:106`) and
  `manage_bees` (`src/farmbench/tools/livestock/apiary.ts:42-58`) are advertised
  whenever their phase is open.
- The standard opening already has a herd, machines and structures
  (`src/farmbench/engine/scenario.ts`, `LIVESTOCK`, starting fleet, `STRUCTURES`),
  so at day 1 the active set is `farm, livestock, machinery, storage`
  (`active-domains.ts:11-35`); apiary, manure and aquaculture are the growth paths.

## What works

The agent can read both the domain set and the capability map at any time, and the
activation tool names are in the advertised tool list from the first envelope. No
activation needs a hidden unlock.

## What is broken or missing

1. **The `systems` list in the same observation is not the run's system set**
   (see stage 5/6 and finding F1). It is reconstructed from domains, so before an
   apiary exists it omits `apiary`, and it never lists `competitors`.
2. **Apiary activation is not offered as a lever.** The `bees` profit opportunity
   is only available once an apiary already exists
   (`src/farmbench/engine/profit-opportunities.ts:557-558`), and there is no
   "establish apiary" opportunity, while `bootstrap_herd` exists
   (`profit-opportunities.ts:224-229`, availability `:589-595`). An agent that
   plans from `opportunities` rather than the raw tool list never learns how to
   start bees (finding F3).

## How to fix

- Project the session's actual system set into `get_observation` instead of
  reconstructing it (F1 fix).
- Add an apiary bootstrap opportunity whose tool is `manage_bees` with
  `action: establish`, available when cash covers the hive value and the apiary is
  empty (F3 fix).

## Runtime status

Not re-probed. Claims above are source-verified only.

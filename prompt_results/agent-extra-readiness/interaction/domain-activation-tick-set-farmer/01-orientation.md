# Orientation

## Scope

Do observation tools surface the current active domains and the enterprise activations available
to the agent before it acts?

## What the code does

- `get_observation` (`src/farmbench/tools/registry/observe.ts`, `observeToolEntries`) calls
  `buildObservation(state, { systemNames: context.systemNames })`.
- `buildObservation` returns `domains: activeDomains(state)`, `capabilities: domainCapabilityMap(state)`
  and `systems: options.systemNames ?? observedSystemNames(state)` at
  `src/farmbench/engine/observe.ts:6029-6031`, matching `lat.md/state-model.md#Active domains`.
- The dispatcher supplies `systemNames: session.expectedSystems` (`src/farmbench/runner/dispatcher.ts:1585`),
  so the agent-visible `systems` field is the exact assembled tick set.
- The dispatcher envelope also carries `availableTools` for the current phase
  (`src/farmbench/runner/dispatcher.ts`); `manage_bees`, `buy_livestock`, `buy_machine` and
  `build_fish_pond` are admitted at a fresh seed-1 open because they declare no `prerequisite`
  (`src/farmbench/tools/registry.ts:1104`).

## Probe (seed `"1"`)

- Initial `get_observation`: `domains = [farm, livestock, machinery, storage]`,
  `capabilities` = 7 rows, `systems` = the 13-name fixed set; `availableTools` includes
  `manage_bees`, `buy_livestock`, `build_fish_pond`, `file_report`.
- After `manage_bees { action: "establish" }`: `domains = [farm, livestock, apiary, bees,
  machinery, storage]`, `capabilities` flips the apiary row to `enabled: true`, and the `bees`
  opportunity appears (sorted by relevance).

## What is broken or missing for an agent

- **Activation lever discovery is indirect (F5).** `opportunities` never lists an apiary
  establishment lever before activation: the `bees` opportunity is gated on
  `state.apiary.length > 0` (`src/farmbench/engine/profit-opportunities.ts:562`), and there is no
  `bootstrap` entry for apiary/aquaculture/manure. The agent can only discover
  `manage_bees action=establish` by reading the tool description in `availableTools`.
- **A visible lever is not actionable (F4).** `visibleProfitOpportunities` advertises
  `{ id: "pond", tool: "build_fish_pond" }` because `opportunityAvailable('pond')` only checks
  `fields.length > 0 && cash > 0` (`src/farmbench/engine/profit-opportunities.ts:615`), while the
  probe shows `build_fish_pond` returns `FIELD_NOT_OWNED` because the seed field is leased.
- **Capability rows are misleading (F1/F6).** `capabilities` reports the apiary as
  `present: true` with note `"no apiary state (legacy)"` before activation because `present` is
  `Array.isArray(state.apiary)` and `state.apiary` is always a core array.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **partial** — active domains and exact tick set are surfaced; enterprise-activation
  affordances are only weakly surfaced.


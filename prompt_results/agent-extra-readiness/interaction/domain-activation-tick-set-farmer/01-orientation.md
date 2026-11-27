# Stage 1 — Orientation

The agent should see the current active domains and the tools that can activate new ones before it acts.

## Intent (docs)

`lat.md/state-model.md#Active domains` says optional enterprises activate from state presence, not configuration flags, and that capability reports distinguish absent from misconfigured state.

## Source-verified

- `src/farmbench/engine/observe.ts#buildObservation` publishes `domains: activeDomains(state)` at `:2441` and types it at `:1715-1716`. Because `buildObservation` feeds provider prompts and `get_observation`, the agent sees the live domain list on every read.
- Enabling tools are registered unconditionally: `buy_livestock` at `tools/livestock/livestock.ts:99-106` (domain `livestock`), `manage_bees` at `tools/livestock/apiary.ts:45-52` (domain `apiary`), `buy_machine` at `tools/registry/machinery.ts:864-870` (domain `machinery`). None is hidden behind a prerequisite that would prevent activation; `hasDomain` gates only *dependent* tools (`tools/registry.ts:722`, `runner/dispatcher.ts:1124`).
- `domainCapabilityMap` is surfaced as high-severity alerts when a capability is enabled but not present (`engine/observe-alerts.ts:1296-1304`), but Stage 3 shows that condition is unreachable by construction.

## Verdict

**Works.** Domain list and enabling tools are both visible; only the tick-system set is missing from the agent's view (F2).

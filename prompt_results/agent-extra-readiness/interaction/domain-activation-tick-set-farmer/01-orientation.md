# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Every observation carries the live domain set and capability rows:
  `src/farmbench/engine/observe.ts#buildObservation` writes
  `domains: activeDomains(state)` and `capabilities: domainCapabilityMap(state)`
  (observe.ts:4366-4367). `lat.md/state-model.md#Active domains` documents this.
- The tool registry narrows by domain at the same authority:
  `src/farmbench/tools/registry.ts#availableToolsForState` hides
  `LIVESTOCK_ONLY_TOOLS` until `hasDomain(state, 'livestock')`, so the agent sees
  the activation tools only when the enterprise exists.
- The dispatcher records `activeDomains: activeDomains(session.run.state)` in
  session telemetry (`src/farmbench/runner/dispatcher.ts`, dispatcher.ts:1274),
  so operator traces show the same set the agent sees.

## What is broken or missing

- The agent is never told *which purchase* activates a domain. No observation
  field maps a domain to its enabling tool; the agent must infer it from the
  tool registry. This is a low-severity discoverability gap, not a wrong value.
- `capabilities` has no row for `bees` (see stage 3), so an agent reading the
  capability list cannot tell that hive work is served by `apiary`.

## Fix

- In `domainCapabilityMap`, add a `bees` row (enabled/present from
  `state.apiary.length > 0`) and a `farm` row, or document explicitly in the
  observation schema that `bees` shares `apiary`'s row.

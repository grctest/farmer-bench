# 01 — Tool exposure

**Question:** is the observe tool registered, routed by the dispatcher and
callable from a fixed-seed run?

## What the design says

`lat.md/tools.md#Observations` says `[[src/farmbench/engine/observe.ts#buildObservation]]`
projects alerts (with other reads) into one `Observation`, and
`lat.md/tools.md#Tool registry` says `[[src/farmbench/tools/registry.ts#availableToolsForState]]`
narrows the immutable registry by phase and farm state, while
`[[src/farmbench/runner/dispatcher.ts#invokeTool]]` decides admission.

## What the code does (source-verified)

- `src/farmbench/tools/registry/observe.ts:327` registers `get_observation`
  (`domain: 'observe'`, `phase: '*'`, `readOnly` not required) with an
  `invoke` that returns `buildObservation(state, options)` alongside
  `stateHash`, `navBasis`, `evidenceStatusSummary` and rumours. This is the
  live caller chain for the observation builder.
- `src/farmbench/tools/registry.ts:1092` `availableToolsForState(state, phase)`
  admits the tool (no prerequisite, no `available` predicate) and
  `src/farmbench/runner/dispatcher.ts` routes through `findTool`/`invokeTool`.
- `src/farmbench/providers/prompt.ts` trims `observation.alerts` to
  `MAX_PROMPT_ALERTS = 25` by `alertPriority` (see 04), so the alert slice
  reaches a provider prompt, not just the raw tool result.

## Live evidence (runtime-probed, `--seed 1`)

`createRun({ seed: '1' })` → `createSession` → `invokeTool(session,
'get_observation', {})`:

```
available get_observation: true
code: OK status: ok
alertCount: 18
severityCounts: {"high":1,"medium":11,"low":6}
sortedByPriority: true
duplicateIds: []
```

The same tool returned `OK` after advancing two simulated days (36 alerts) and
after a mid-run herd purchase + treatment (critical alert present, see 06).

## Status

- **Works.** Registered in the immutable registry, admitted by phase/state,
  routed by the dispatcher and callable from a seeded session.
- Evidence class: `runtime-probed` + `source-verified`.
- Note: `get_observation` is phase `'*'`, so read-only access is available in
  every phase including night; the dispatcher still records the observation.


# Stage 7 — Phase transition

## Question

When the phase opens, does the tool become both listed and callable without a stale lock?

## Intended contract (docs)

`lat.md/tools.md#Observations:25` states phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase. `lat.md/simulation.md#Phase clock:9-11` says four phases drive interaction budgets and phase-gated tools stay consistent. `lat.md/runner-internals.md#Phase control and reflection:17` covers phase advancement.

## What works

- The seed-1 probe drove night → morning via `endPhase(nightRun)` and re-created a session. `scout_field_visit`, rejected at night, returned `ok:true`, `status:'ok'`, `code:'OK'` the next morning, with `availableTools` count back to 390. No stale phase lock persisted across the boundary.
- Lock state is keyed per phase/round: `session.failureCounts` and `session.lockedCalls` are reset on phase commit (the day-2 morning scout record id `SCOUT-F-001-0-2-1` confirms the fresh phase). The 3-strike lock payload includes `lockedUntilPhase: 'next phase'` (`dispatcher.ts:942-950,1132-1139`).
- `get_info_network` is continuously callable across all transitions (read-only, `phase:'*'`).

## What is broken or missing for an AI agent

- **The night phase-lock itself carries no `lockedUntilPhase`.** The night `PHASE_NOT_ALLOWED` rejection (`dispatcher.ts:1010-1021`) is a separate code path from the 3-strike lock and lacks the recovery hint the docs promise for phase locks. An agent calling `scout_field_visit` at night gets `reason:'night is non-interactive; commit actions before end_phase'` but no machine-readable "clears at morning".
- **The tool is re-advertised at night even though it reopens only at morning.** Because discovery at night lists `scout_field_visit` (Stage 4/5), the agent is invited to call it during a window where it is unusable, then must infer the reopen phase from prose. This is a phase-transition consistency gap, not a stale state bug.

## Fix

1. Add `lockedUntilPhase: 'next phase'` (or `enablingPhase: 'morning'`) to the night rejection data in `invokeToolCore:1010-1021` so the recovery path matches `lat.md/tools.md#Observations:25`.
2. Combined with the Stage 2 filter, ensure the tool disappears from night discovery and reappears in morning discovery in the same `endPhase` commit, making "listed == callable" hold across every transition.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022`, `:1129-1144`; `src/farmbench/engine/facade.ts#endPhase:232-...`; `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase`; `lat.md/tools.md#Observations:25`; `lat.md/simulation.md#Phase clock:9-11`; `--seed 1` probes `probes/out-envelopes.json` fields `night.scout`, `morningAfterNight.scout`.

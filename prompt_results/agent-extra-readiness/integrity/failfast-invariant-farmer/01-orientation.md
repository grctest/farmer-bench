# Stage 1 — Orientation

Question: do observation tools surface the state and enabling tools before any mutation is attempted?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` projects the settled state, alerts with enabling tools, deadlines, notices and the previous-day result; `src/farmbench/tools/registry.ts#availableToolsForState` narrows the tool list to what the current phase/state admits (source-verified).
- The prompt states the phase and round budget, and refusals carry an enabling tool through the registry result policy.

## What is broken or missing

- The observation does not expose invariant health or pending validation errors before a mutation; the agent only learns on rejection. Minor for a valid state.

## Evidence

- Source-verified: `observe.ts#buildObservation`; `registry.ts#availableToolsForState`.

# Stage 7 — Run-state effect

## Question

Does either close path mutate canonical run state, or is it purely a benchmark computation?

## Probe performed

`createRun({ seed: '1', catalog })` → `stateHash(run.state)` → call both closes on synthetic input → `stateHash` again → `endPhase(run)` → `stateHash`.

| Step | `stateHash` |
|---|---|
| Before closes | `e1dabc098e4957b33426973442551b546e523666ed5060f42c7f9f4b0f620e8d` |
| After both closes | `e1dabc098e4957b33426973442551b546e523666ed5060f42c7f9f4b0f620e8d` |
| After one `endPhase` | `8024dbba7d8f2f97b4bdc38fe4f96eeb5eca6c62e95d3a0880acd21ce75b4aeb` |

`runStateHash.unchangedByCloses: true`; `runStateHash.changedByTick: true`. The synthetic input object was also unchanged (`inputUnchanged: true`). This confirms the closes are pure functions of their inputs and never touch run state; the tick is what mutates state.

## What works

- Purity is real and desirable for a benchmark: no hidden settlement, no accidental NAV drift, no cross-contamination between profile samples.
- `lat.md/spatial-realism.md#Grid truth:15-17` correctly describes grid advancement as a tick-gated system (`grid-tick.ts#applyGridTickToState`), distinct from the close bench.

## What is broken or missing for an AI agent

- **A parity metric that cannot change any decision is not a trustworthy result.** Neither the run's score, settlement, ledger, observation, nor any tool branch reads the close value or a parity verdict (caller trace, stage 5: no runner caller). A divergence would affect nothing a farmer or a scoring run observes.
- The only observable effect of the close computation is CPU timing inside a profile that itself has no publisher (stage 8).
- `benchNightClose` *does* mutate its `FieldGrid` (`io.ts:207` writes `field.qDay[cellIndex]`), but it is a synthetic scratch grid with no caller, so no run-state effect follows from it either.

## Fix

1. If night-close parity is load-bearing, route the chosen close through the tick's grid settlement (e.g. `grid-tick.ts#applyGridTickToState`) so parity failures change an observable outcome; otherwise rename the harness to "bench-only close comparison" and drop the publication claims.
2. Add a "no run-state effect" assertion to the profile test suite so the purity contract is pinned explicitly, not merely inferred from a probe.

## Evidence citations

Probe fields `runStateHash.before`, `runStateHash.afterBothCloses`, `runStateHash.unchangedByCloses`, `runStateHash.afterOneEndPhase`, `runStateHash.changedByTick`, `inputUnchanged`; `src/farmbench/engine/facade.ts#stateHash:328`, `#endPhase`; `src/farmbench/engine/spatial/io.ts#benchNightClose:192-208`; `lat.md/spatial-realism.md#Grid truth:13-17`.

# Stage 4 — Phase advance

## Question

Can the agent still advance out of Night while the gate is active?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` names phase-advance tools as one of the three categories that remain callable at Night. `lat.md/runner-internals.md#Phase advancement module` says `advanceSessionPhase` commits a completed phase and `advanceInteractivePhase` handles the evening→night→morning cascade. `lat.md/error-model.md#Tool result codes` pins `PHASE_ADVANCEMENT_NOT_FINAL` as the batch guard for misplaced phase-advance calls.

## What works

- **Single-call advance survives the active gate.** In a forced `--seed 1` Night session (`clock:t3`), `invokeTool('end_phase', {})` returned `code:'OK'` and moved the clock to `morning:d2:t4`. The gate explicitly exempts `end_phase` and `end_day` at `src/farmbench/runner/dispatcher.ts:1007-1008`, and the round-budget guard also excludes them at `:893-894`, so a zero-round Night phase cannot deadlock the agent.
- **The advance is a real state transition, not a notice.** `invokeToolCore` calls `advanceInteractivePhase` (`dispatcher.ts:1421`), which calls `advanceSessionPhase` → `endPhase` → `runTick`; the Night tick settles real ledger/finance state (see [08-evidence-and-settlement.md](08-evidence-and-settlement.md)).
- **Batch semantics are correct**: `invokeBatch:1493-1507` rejects any `end_phase`/`end_day` call that is not last with `PHASE_ADVANCEMENT_NOT_FINAL` before any handler runs.

## What is broken or missing for an AI agent

- **`end_day` is exempt from the Night gate but is not actually callable at Night**: `src/farmbench/runner/dispatcher.ts:1187-1211` rejects it with `NOT_IN_REFLECTION` unless `session.reflectionPhase` is true. The docs' plural "phase-advance tools remain callable" therefore reduces to `end_phase` alone during Night; `advance_one_day` (also a phase-advance tool) is **not** exempt and is refused `PHASE_NOT_ALLOWED`. An agent probing alternatives gets inconsistent results for three tools that all look like "advance".
- **In normal flow the agent cannot advance *into* Night as a separate step**: evening `end_phase` performs evening→night→morning in one call (`advanceInteractivePhase:225-235`), so "advance out of Night" is something only a forced/resumed session ever needs.
- **Reflection window blocks `end_phase`**: in the 9-call normal-flow trace, calls 3–5 at `morning:d2` returned `PHASE_NOT_ALLOWED` until reflection resolved; the failure code is the same as the Night gate's, so an agent cannot distinguish "reflection closed" from "night blocked" without reading `data.reason`.

## Fix

1. Document the advance contract precisely in `lat.md/simulation.md#Phase clock`: at Night only `end_phase` advances; `end_day` is reflection-only and `advance_one_day` is a multi-day tool blocked while non-interactive.
2. Give reflection-close rejections a distinct code (e.g. `NOT_IN_REFLECTION`) in the `end_phase` path instead of the generic `PHASE_NOT_ALLOWED`, so the Night gate's code remains diagnostic.
3. If Night is to be an observable phase, split the cascade in `advanceInteractivePhase` so evening→Night is one advance and Night→morning is the explicit "advance out of Night" call the docs describe.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:893-894,1001-1022,1187-1211,1421`; `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:209-251`; `src/farmbench/runner/dispatcher.ts#invokeBatch:1493-1507`; probes `probe.out` (`phaseAdvance`, `normalFlow.dayEnds`) and `probe-365-phase-observability.out`.

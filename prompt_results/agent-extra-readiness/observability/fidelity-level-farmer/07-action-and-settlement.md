# 07 — Action and settlement

## Question

Confirm an agent acting under any fidelity still settles against the same underlying state.

## Verdict

**Pass.** Actions and settlement are independent of the view fidelity. In fixed-seed probes, the same real action plus phase advances produced identical `stateHash`, `navCents`, `cashCents` and clock under `full`, `noisy`, `delayed` and `missing`.

## Source check (`source-verified`)

- `src/farmbench/runner/dispatcher.ts#invokeTool` calls `invokeToolCore` first (the mutation path) and only afterwards calls `observationWithSessionContext` on the result data (`dispatcher.ts:1076–1095`).
- The projection functions in `src/farmbench/runner/observability.ts` are pure copies; no projection result is written to `session.run.state`.
- `src/farmbench/engine/observe.ts#buildObservation` is read-only over state. The session's observation cache does not feed back into state.
- The prompt path `src/farmbench/providers/prompt.ts#buildDayPrompt` applies `applyObservability` to a freshly built observation; it never models an action from a projected object.
- The canonical settlement path (`invokeToolCore` → engine mutation → snapshot/commit) is identical for every fidelity level.

## Runtime probe (`runtime-probed`, seed 1)

For each level `full`, `noisy`, `delayed`, `missing` on a fresh `createRun({seed:'1'})`:

1. `invokeTool(session, 'buy_sensor', { sensorId: 'rain_gauge', fieldId: 'F-001' })` → `OK`
2. Advance eight phase steps (`end_phase` / `end_day` when `session.reflectionPhase` is true) → all `OK`
3. Compare snapshots:

| Level | `stateHash` | `navCents` | `cashCents` | clock |
|---|---|---|---|---|
| full | `d9ca211b…4b4b31` | 22052642 | 9839697 | day 3 morning, tick 8 |
| noisy | `d9ca211b…4b4b31` | 22052642 | 9839697 | day 3 morning, tick 8 |
| delayed | `d9ca211b…4b4b31` | 22052642 | 9839697 | day 3 morning, tick 8 |
| missing | `d9ca211b…4b4b31` | 22052642 | 9839697 | day 3 morning, tick 8 |

A separate 48-phase parity probe (handling reflection) also ended with identical `stateHash cdbcd37a…e17d5` and `navCents 22052029` at day 5 morning under all four levels.

## What works

- View fidelity never enters the mutation or settlement path.
- Tool availability and action codes are unaffected by fidelity.
- The `get_observation` read itself is side-effect free (`stateHash` unchanged before/after reads in all probes).

## What is broken or missing

No defect found in action/settlement parity. One operational nuance observed during probing: a naive loop calling `end_phase` without checking `session.reflectionPhase` receives `PHASE_NOT_ALLOWED` during reflection; using `end_day` (as `dispatcher-scripted.ts#runDispatcherNoopYears` does) works. This is expected phase-lock behavior, not a fidelity defect.

## Fixes

None required for this stage. Add a regression test that runs the same short action/advance script under all four levels and asserts equal `stateHash` and `navCents`.

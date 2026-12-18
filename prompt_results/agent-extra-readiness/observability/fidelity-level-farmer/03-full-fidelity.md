# Stage 3 — Full fidelity

**Verdict: PASS.** At `full`, both projection functions are the identity, so the agent sees exactly the raw `buildObservation` output (plus the documented session transcript on `get_observation`), and nothing is written back to state.

## What the docs promise

- `lat.md/providers.md#Fidelity and perturbation`: `full` returns the input untouched.
- `lat.md/tools.md#Observations`: `buildObservation` is the single projection of farm truth; the provider loop rebuilds it per round and trims it to the context window.
- `lat.md/runner-internals.md#Turn transcripts`: for `get_observation`, the dispatcher injects the current-day transcript, applies observability and stores the projected view.

## What the code does

- `src/farmbench/runner/observability.ts#applyObservability` line 190: `if (level === 'full') return observation;` — the exact same object reference, no copy, no metadata added.
- `src/farmbench/runner/observability.ts#applyAgentObservability` line 362: `if (level === 'full') return value;` — same identity for every read payload.
- `src/farmbench/providers/prompt.ts#buildDayPrompt` passes the cached raw observation straight through at `full`; the only later change is the documented prompt-side alert ranking (`selectPromptAlerts`), which deduplicates by id and is independent of fidelity.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` builds `withTranscript` first (raw observation + current-day transcript) and then calls `applyObservability`; at `full` the returned view is that object unchanged.

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` → `applyObservability`; and `invokeTool` → `invokeToolDispatch` → `observationWithSessionContext` → `applyObservability`.

## Verification notes

- The transform adds no `observability` metadata at `full`, so a full run is byte-identical to a raw observation. A test in `tests/unit/runner/agent-surface.test.ts` pins `applyObservability(full, {level:'full'})` to the same object (`toBe`), and `tests/unit/providers/provider-observability.test.ts` asserts that a non-full prompt carries the level.
- The differences between the `get_observation` full view and a bare `buildObservation` call are session context deliberately added before projection: `activity.transcript` (`dispatcher-transcript.ts` lines 83–90, described in `runner-internals`) and the round/failure-lock telemetry from `src/farmbench/tools/tool-codes.ts#withObservationRounds` (called in `dispatcher.ts` around line 1644). No farm-state field is added or changed.

## What works

- Full fidelity is a true pass-through on both the prompt and the read path.
- No copying means no chance of a value drifting in the transform.

No findings for this stage.

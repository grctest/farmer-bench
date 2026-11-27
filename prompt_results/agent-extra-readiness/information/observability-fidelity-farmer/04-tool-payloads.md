# Stage 4 — Tool payloads

This stage checks whether tool results and payloads carry the same values at every fidelity level, as the narrow lens requires.

## Live caller chain for the leak

`src/farmbench/runner/dispatcher.ts#invokeTool:803,851-868` calls `invokeToolCore`, then line 852 calls `observationWithSessionContext(session, name, result.data)`. In `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:41-69`:

- line 47 returns unprojected data only when the tool is missing or **not** read-only;
- for any other read-only tool (line 48-54), it calls `applyAgentObservability(data, {level: session.observability, seed, currentDay, currentYearIndex})`;
- for `get_observation` (lines 56-68), it calls `applyObservability` on the observation plus transcript.

Back in `dispatcher.ts:853-859`, the projected value becomes `ToolEnvelope.data`; line 867 caches that envelope in `session.idempotency`. `src/farmbench/runner/scripted.ts#…:819` repeats the same projection for the direct execution path.

## Observed payload differences (probe §5)

| Fidelity | `get_observation` payload |
|---|---|
| `full` | `field0.soilWaterMm 140`, `field0.gddAccrued 0`, `herd0.healthPct 100`, alerts `[]`, `observability` `undefined` |
| `noisy` | `soilWaterMm 148.57`, `healthPct 97.2`, `observability: {level:"noisy", notes:[...]}` |
| `delayed` | same numbers as full, `observability: {level:"delayed", notes:[...]}` |
| `missing` | `field0` absent, `observability: {level:"missing", notes:[… "1 record(s) are missing …"]}` |

`applyAgentObservability` (`observability.ts:322-405`) also rewrote a synthetic read payload: `fields[0].soilWaterMm 25 → 25.43` at `noisy` via `NOISY_NUMERIC_KEYS:297-304`, and injected `observability` metadata at the root (line 398-403). A 20-record `missing` projection dropped `fields 20→17` and `records 20→18` via `MISSING_RECORD_KEYS:271-295`, while `fieldHistory` was untouched.

## What works

- Mutation tool results are **not** projected: probe §6 compared `end_phase` at `full/noisy/missing` and got identical codes `["OK","OK","OK","PHASE_NOT_ALLOWED"]`, identical data, and identical `stateHash e2187602…`.
- Projection creates copies; it does not mutate canonical state (probe §8 `stateUnchanged=true`).
- A reused idempotency key returns the same envelope, so the level cannot change mid-round for the same call.

## What is broken for the lens

The payload itself — not merely the prompt string — carries fidelity-derived numbers and a `level` tag. `lat.md/providers.md#Fidelity and perturbation` promises fidelity changes "what the model sees", and `lat.md/tools.md#Observations` calls these "compact agent views", but the audit lens explicitly requires tool payloads to be invariant. Under the lens this is a defect (F2): an agent that records `get_observation().fields[0].soilWaterMm` as evidence, or a downstream harness that diffs tool payloads, sees different values at different fidelities despite identical canonical state.

## Fix direction

Render fidelity only into the prompt body built at `prompt.ts:263-294`. Have `invokeTool` return the canonical `result.data` for read tools (drop the projection call at `dispatcher.ts:852` and the `applyAgentObservability` branch at `dispatcher-transcript.ts:47-54`), or expose the projected view under an explicitly non-canonical key such as `promptView` that mutation/settlement code never reads.

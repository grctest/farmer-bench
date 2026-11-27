# Stage 3 — Full fidelity

## Question

Does the `full` view match the raw `src/farmbench/engine/observe.ts#buildObservation` output exactly?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` states observability and perturbation change what the model sees, never canonical state; `applyObservability` applies levels at the prompt boundary. `lat.md/tools.md#Observations` describes `buildObservation` as the canonical compact projection. `lat.md/design-decisions#Determinism first` requires seed-addressed, wall-clock-free, bit-identical replay.

## What works

- **`applyObservability(obs, {level:'full'})` is literally the identity function** — source `observability.ts:176-177`: `if (level === 'full') return observation;`. No copy, no metadata, no filtering.
- **`applyAgentObservability(value, {level:'full'})` is also the identity** — source `observability.ts:329-330`.
- **Probe confirmation at `--seed 1`:** `full equals raw=true` for `buildObservation(baseRun.state, {seed:'1'})` compared deep-equal against `applyObservability(raw, {level:'full', seed:'1'})`. The synthetic read payload probe likewise returned `proj full equals input=true`.
- The seed-1 opening `full` view has 1 field (`F-001`, `soilWaterMm 140`, `soilTemperatureC 10`, `gddAccrued 0`), 1 herd, 0 work orders, 0 notices, 1 posting, 1 canonical alert (`nutrient:status:F-001`), and **no** `observability` metadata key.

## What is broken or missing for an AI agent

- **The prompt does not say the level is `full`.** `buildDayPrompt` output at `full` contained neither the token `full` nor an `observability` block, while `noisy` contained both (probe §I: `mentionsLevel=false` vs `true`). An agent has no positive signal that its readings are canonical; it can only infer the absence of a warning. This is a Low finding folded into F7.
- **The session context is added even at `full`.** `dispatcher-transcript.ts#observationWithSessionContext:56-64` appends the current-day transcript to `activity` before `applyObservability`. Therefore the `get_observation` envelope at `full` is *not* byte-identical to `buildObservation` alone — it is `buildObservation` plus session transcript. This is intentional per `lat.md/runner-internals#Turn transcripts`, but it means "full equals raw" holds for the function, not for the envelope.

## Fix

Emit an explicit `observability: {level:'full', notes:[…]}` disclosure in the `full` prompt and document that the dispatcher envelope augments `activity.transcript` even at full fidelity. No change is needed to `applyObservability` itself.

## Evidence citations

`src/farmbench/runner/observability.ts:176-177,329-330`, `src/farmbench/engine/observe.ts#buildObservation:895`, `src/farmbench/runner/dispatcher-transcript.ts:56-68`, `src/farmbench/providers/prompt.ts#buildDayPrompt:216`; `--seed 1` probe fields `full equals raw=true`, `proj full equals input=true`, `view level=full … observabilityLevel=none`, `prompt level=full mentionsLevel=false`.

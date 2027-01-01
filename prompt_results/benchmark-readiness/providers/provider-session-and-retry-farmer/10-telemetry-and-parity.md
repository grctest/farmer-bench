# Stage 10 — Telemetry and parity

## Documented contract

`lat.md/providers.md#Retries, telemetry, and evidence` says telemetry is best-effort (provider turns batched in groups of 32 before `recordProviderTurns`; failures become `telemetryErrors` without changing the day outcome); `compareToolSchemaParity` and `comparePromptParity` are advisory checks, not gates.

## What works

- `src/farmbench/providers/session.ts#flushTurns` batches pending turns, calls `recordProviderTurns` (or per-turn fallback), and pushes thrown messages into `telemetryErrors` without throwing; `beginInferenceRequest`/`finishInferenceRequest` are similarly wrapped.
- `compareToolSchemaParity` fingerprints `{name, description, inputSchema}` and reports `divergent`, `missingTools`, `extraTools`, `parityHeld`; `comparePromptParity` compares prompt fingerprints keyed by `day:phase:round` and reports `mismatchedPrompts`; neither alters outcomes.
- `tests/unit/providers/provider-telemetry.test.ts` passed: durable telemetry records request start/failed completion and completed requests.
- `provider-contract.test.ts` passes the telemetry/identity contract (`records telemetry, failure class and request identity`).

## Broken or missing

- No defect found in telemetry or parity; they are advisory and do not gate a run.

## Fix

- None required.

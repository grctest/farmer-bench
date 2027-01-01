# Stage 9 — Failures

## Documented contract

`lat.md/providers.md#Session loop` says provider errors end the day instead of throwing; a mismatched prompt fingerprint or malformed text-only payload is `no_action_response` and dispatches nothing; unexpected exceptions in a tool batch are recorded as `harness_error` and return `agent_failure`; `lat.md/season-workflows.md#Attempt execution module` says `seasonFailureClass` preserves `harness_error`, `context_overflow`, `round_budget`, `no_action_response` verbatim.

## What works

- `runProviderDay` never throws on provider errors: it catches, classifies, records the transcript row and returns `result('provider_failure','provider_failure')`.
- Probe: malformed text `this is not a valid envelope {` → `outcome:"agent_failure"`, `failureClass:"no_action_response"`, `noAction:1`, `malformed:1`.
- Probe: empty text → `outcome:"completed"`, `noAction:1` (empty text without calls is counted; call envelope `{"calls":[]}` is a clean no-op).
- Probe (harness fault via `store.checkpointRun` throw): `outcome:"agent_failure"`, `failureClass:"harness_error"`, `harnessErrors:1`, `at:"provider:invoke-batch"`.
- Probe: batch with a malformed tool name does NOT throw; it becomes tool envelopes, so no false harness failure.
- Tests: `session-day-loop.test.ts#unexpected batch execution faults are harness failures` passes.

## Broken or missing

- **Medium — provider-classified `CONTEXT_OVERFLOW` becomes `provider_failure`.** Probe `/tmp/provider-probe2.ts`: a scripted provider throwing `ProviderError('CONTEXT_OVERFLOW', …, retryable:false)` yields `outcome:"provider_failure"`, `failureClass:"provider_failure"`, `retries:0`. `seasonFailureClass` (`src/farmbench/season/attempt.ts`) would therefore classify the attempt as `provider_failure`, not `context_overflow`; the `context_overflow` outcome is only produced by the session's own prompt-window overflow branch. The audit prompt expects context-overflow classification to survive to failure attribution.
- Low: `runProviderDay`'s harness-fault detection on normal tool-batch faults relies on the dispatcher throwing; the probe shows a bad tool name/args may return normal failure envelopes instead (not a crash).

## Fix

- In the error branch of `runProviderDay`, after `classifyProviderError`, if the code is `CONTEXT_OVERFLOW` return `result('context_overflow', 'context_overflow')` (still non-retryable). Add a scripted-provider test asserting the day outcome and `seasonFailureClass`.

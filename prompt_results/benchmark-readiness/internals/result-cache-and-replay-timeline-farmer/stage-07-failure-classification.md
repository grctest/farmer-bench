# Stage 07 — Failure classification

## Promise

`classifyFailure`, `classifyProviderFailure`, `failureClassForAttempt` and `NO_ACTION_POLICY` map outcomes without collapsing distinct categories.

## Observed

`src/farmbench/runner/failure-classification.ts` defines seven classes and a fixed precedence: harness error → interrupted → provider error → agent failure → prompt mismatch → malformed-and-empty → empty/no-tool-call → phase closed with rounds remaining → agent failure. `NO_ACTION_POLICY = 'passive_completed'`.

Probe output:
```
classifications harness_error,interrupted,provider_failure,agent_failure,no_action_response,agent_failure,agent_failure,harness_error,passive_completed,true,true
```
- `harnessError:true` → `harness_error`
- `interrupted:true` → `interrupted`
- `hasProviderError:true` → `provider_failure`
- `agentFailure:true` → `agent_failure`
- `responseText:''` → `no_action_response`
- well-formed text with 0 calls → `agent_failure`
- text with 1 call → `agent_failure`
- `classifyProviderFailure === classifyFailure` and `failureClassForAttempt === classifyFailure` are true, matching the documented shared alias.

`failureClassForAttempt` is live in `src/farmbench/season/attempt.ts:148`.

## Verdict

**Works.** Distinct outcomes are not collapsed; provider/attempt aliases are explicitly documented.

## Fix

None.

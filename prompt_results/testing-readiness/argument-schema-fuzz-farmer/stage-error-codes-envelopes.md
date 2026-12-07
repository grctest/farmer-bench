# Stage: error codes and envelopes

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `classifyToolError` | yes | yes | handler throws | yes | code + harness flag | per call | yes |
| `canonicalToolCode` | yes | yes | envelope | yes | alias normalization | per call | yes |
| `requireToolResultCode` | yes | yes | dispatcher | yes | throws on unknown | per call | yes |
| `toolStatusForCode` | yes | yes | envelope | yes | ok/queued/partial/rejected/error | per call | yes |
| `isFailedEnvelope`/`isSuccessfulEnvelope` | yes | yes | callers | yes | narrowing | per call | yes |
| Attestation `ignoredArgs` | computed | yes | validation | **not propagated** | partial | per call | yes |

## Trace

- Tool/schema: result codes live in `src/farmbench/tools/tool-codes.ts`.
- Registration/availability: `CANONICAL_TOOL_ERROR_CODES`, `TOOL_RESULT_CODES`, `BOUNDARY_RESULT_CODES`, `LEGACY_TOOL_CODE_ALIASES` and `DOMAIN_REJECTION_CODES` define the vocabulary (`tool-codes.ts:898-914`).
- Handler: `classifyToolError` maps `HarnessError` to `HARNESS_ERROR`, `FarmBenchValidationError` to `VALIDATION_ERROR`, a `FarmBenchError` to its code, and any other throw to `HARNESS_ERROR` with `harness: true` (`tool-codes.ts:942-955`).
- Engine mutation: none.
- Scheduler/Night caller: dispatcher builds envelopes for both arms.
- Observation/alert: `toolStatusForCode` derives the agent-visible status (`src/farmbench/tools/registry-types.ts:423-441`).
- Ledger/NAV: not applicable.

## Gap SCH-02: attestation ignoredArgs are discarded

`validateToolArgs` computes `ignoredArgs` from `CALLER_ATTESTATION_ARG_KEYS` (grade, moisture, health, price) (`src/farmbench/runner/tool-validation.ts:66-94`, `111`) and returns it on both arms. The dispatcher checks only `validatedArgs.ok` (`src/farmbench/runner/dispatcher.ts:1273-1283`) and never reads `validatedArgs.ignoredArgs`. A later guard discloses only price-like keys (`dispatcher.ts:161-186`, using `REJECTED_PRICE_ARG_KEYS`). So a caller sending `grade`, `moisturePct` or `healthPct` gets no `ignoredArgs` disclosure unless the handler happens to echo it. That is silent acceptance of a non-authoritative attestation.

## Evidence class

Source-verified (file:line). Runtime not re-probed.

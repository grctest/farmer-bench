# Step 2 — Classify

Assign each failure to a family: validation/shape, agent input, domain rejection, provider failure, harness fault.

## Source-verified classification chain

`src/farmbench/tools/tool-codes.ts:941-955` (`classifyToolError`):

| Thrown value | Code | `harness` |
|---|---|---|
| `HarnessError` | `HARNESS_ERROR` | `true` |
| `FarmBenchValidationError` (incl. `ToolInputError`) | `VALIDATION_ERROR` | `false` |
| other `FarmBenchError` | its stable `code` | `false` |
| unexpected `TypeError`/`RangeError`/other | `HARNESS_ERROR` | `true` |

Its doc comment (`:927-940`) explicitly states that boundary parsers throw `ToolInputError` so an agent mistake is never reclassified as a harness fault. `src/farmbench/runner/dispatcher.ts:1439-1455` calls it, pushes a bounded harness fault only when `classified.harness`, and returns a structured rejection envelope.

Provider failures are a separate family: `src/farmbench/providers/types.ts:45-54` (`ProviderErrorCode`: NOT_CONFIGURED/AUTH/MODEL_NOT_FOUND/RATE_LIMIT/TIMEOUT/CONTEXT_OVERFLOW/UNKNOWN), `:56-80` `ProviderError` carrying `retryable` and clamped `retryAfterMs`, and `:132-215` `classifyProviderError` mapping HTTP 401/403→AUTH (non-retryable), 404→MODEL_NOT_FOUND, 429→RATE_LIMIT (retryable), 408/504→TIMEOUT (retryable), 400 with context text→CONTEXT_OVERFLOW, fallback UNKNOWN. `errorMessage` is used at `:139`.

## Source-verified boundary mapping

`src/farmbench/tools/registry-types.ts:383-399` `toolStatusForCode` maps accepted codes (`toolSucceeded`, `:118-120`) to `ok`/`queued`/`partial`; `isHarnessFaultCode` → `error`; everything else → `rejected`. `dispatcher.ts:625` derives envelope `status` from this function, so a domain rejection is not scored as a model failure.

## Runtime-probed

`bun test tests/unit/core/errors.test.ts tests/unit/rng-isolation.test.ts tests/unit/parallel-determinism.test.ts` → 10 pass / 0 fail; `bun test tests/unit/tools/boundary.test.ts` (with persistence and batch-rollback suites) → 31 pass / 0 fail. No reclassification defect observed.

## Proposed changes

None for the classifier itself. Keep `ToolInputError` at boundary parsers; do not replace it with raw `RangeError` (would become `HARNESS_ERROR`).

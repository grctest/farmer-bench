# Error model

Errors are typed by origin so callers can distinguish agent mistakes, domain rejections, provider failures, and harness faults.

The taxonomy prevents a bad tool argument from being scored as a model failure. See [[core-primitives#Numerics, errors, and fallbacks]] and [[tools#Dispatcher sessions]].

## Error taxonomy

Four families cover wrong shape, out-of-domain values, domain rejection, and internal faults.

[[src/farmbench/core/errors.ts#ERROR_CODES]] defines stable protocol codes and [[src/farmbench/core/errors.ts#FarmBenchError]] carries them. [[src/farmbench/core/errors.ts#FarmBenchValidationError]] marks schema failures at trust boundaries, [[src/farmbench/core/errors.ts#ToolInputError]] marks agent input, and [[src/farmbench/core/errors.ts#HarnessError]] marks programming faults that must fail the attempt.

## Tool result codes

Tool results normalize legacy aliases into one canonical code set.

[[src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES]] is the canonical list and [[src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES]] is the accepted union. The dispatcher's batch guard returns `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` rejections rather than throwing, so a malformed batch is retriable within the round budget. [[src/farmbench/tools/tool-codes.ts#ToolResultCode]] is a closed literal union over canonical, boundary, handler, and protocol codes, so a typo fails at compile time. [[src/farmbench/tools/registry-types.ts#ToolInvocationResult]] keeps handler codes loosely typed because engine helpers return `string`; [[src/farmbench/tools/tool-codes.ts#requireToolResultCode]] narrows them to the closed union at the dispatcher seam and rejects unregistered codes loudly. [[src/farmbench/tools/tool-codes.ts#canonicalToolCode]] normalizes aliases, and [[src/farmbench/tools/tool-codes.ts#classifyToolError]] maps thrown errors onto codes with a harness flag. Engine-emitted refusals such as `DUPLICATE_SPRAY` are registered in both the accepted union and the domain-rejection set so a completed-pass block stays a domain rejection instead of degrading into `HARNESS_ERROR`.

The union combines a small canonical error core with domain-specific result and notice codes returned by handlers. Program codes such as `PRACTICE_BEFORE_APPROVAL` and `PROGRAM_CONFLICT`, and insurance codes such as `CLAIM_LATE` and `INSURANCE_CLAIM_FILED`, are documented in [[information-programs#Information, programs, and insurance#Programs]] and [[information-programs#Information, programs, and insurance#Insurance]]. [[src/farmbench/tools/registry-types.ts#toolStatusForCode]] maps a code to the agent-visible `ok`/`queued`/`partial`/`rejected`/`error` status.

## Provider failures

Provider failures classify transport and HTTP errors separately from farm-domain errors.

[[src/farmbench/providers/types.ts#ProviderError]] carries a stable code and retry hint, and [[src/farmbench/providers/types.ts#classifyProviderError]] maps status and message shapes. Retryability and retry-after drive [[providers#Retries, telemetry, and evidence]].

## Validation boundaries

Validation happens at the boundary: catalog loads, tool args, provider payloads, and persisted reads.

[[src/farmbench/catalog/validate.ts#validateCatalogValue]] validates catalog data, [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] validates tool args, and [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] validates persisted state. Boundary failures become explicit rejections, never partial state.

## Fallback warnings

Recoverable degradations are recorded as warnings rather than swallowed.

[[src/farmbench/core/fallback-warnings.ts#withFallbackWarnings]] scopes a warning sink to an attempt, and [[src/farmbench/core/fallback-warnings.ts#recordFallbackWarning]] records one. Warnings travel into manifests so degraded physics is visible.

## Harness faults

Harness faults are typed, bounded records rather than loose unknown values.

[[src/farmbench/core/errors.ts#HarnessFault]] captures where a fault occurred and a bounded message/stack. [[src/farmbench/core/errors.ts#harnessFaultFrom]] normalizes thrown values and [[src/farmbench/core/errors.ts#appendHarnessFault]] keeps the list under [[src/farmbench/core/errors.ts#MAX_HARNESS_FAULTS]]. These records flow into attempt manifests as diagnostic evidence. [[src/farmbench/core/errors.ts#errorMessage]] is the single audited `unknown`-to-`string` extraction shared by fault records, error classification, and handler rejections, so a thrown non-`Error` never becomes `undefined`.

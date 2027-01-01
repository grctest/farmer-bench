# Error model

Errors are typed by origin so callers can distinguish agent mistakes, domain rejections, provider failures, and harness faults.

The taxonomy prevents a bad tool argument from being scored as a model failure. See [[core-primitives#Numerics, errors, and fallbacks]] and [[tools#Dispatcher sessions]].

The four origins are enforced at different seams: [[src/farmbench/core/errors.ts#ERROR_CODES]] owns the closed protocol vocabulary and [[src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES]] normalizes handler and legacy aliases; [[src/farmbench/catalog/validate.ts#validateCatalogValue]] and [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] reject wrong shapes before handlers run; [[src/farmbench/core/fallback-warnings.ts#withFallbackWarnings]] and [[src/farmbench/core/errors.ts#HarnessFault]] carry degraded-physics and programmer-fault evidence into manifests. See [[error-model#Tool result codes]] for the agent-visible statuses.

## Error taxonomy

Four families cover wrong shape, out-of-domain values, domain rejection, and internal faults.

[[src/farmbench/core/errors.ts#ERROR_CODES]] defines stable protocol codes and [[src/farmbench/core/errors.ts#FarmBenchError]] carries them. [[src/farmbench/core/errors.ts#FarmBenchValidationError]] marks schema failures at trust boundaries, [[src/farmbench/core/errors.ts#ToolInputError]] marks agent input, and [[src/farmbench/core/errors.ts#HarnessError]] marks programming faults that must fail the attempt.

The throw-kind convention is the real contract: `TypeError` means wrong shape or type, `RangeError` means the right type but an out-of-domain value, and `FarmBenchError` is a valid call the farm refuses for domain reasons — callers branch on the `code` of [[src/farmbench/core/errors.ts#FarmBenchError]], never on message text. [[src/farmbench/core/errors.ts#ERROR_CODES]] publishes 39 stable codes and [[src/farmbench/core/errors.ts#ERROR_MESSAGES]] keeps exactly one operator-readable string per code. [[src/farmbench/core/errors.ts#ToolInputError]] extends `FarmBenchValidationError` with the fixed `VALIDATION_ERROR` code, so an agent mistake cannot be reclassified as a harness fault; [[src/farmbench/core/errors.ts#HarnessError]] carries the separate `HARNESS_ERROR` code and fails the attempt instead of scoring it.

## Tool result codes

Tool results normalize legacy aliases into one canonical code set.

[[src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES]] is the canonical list and [[src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES]] is the accepted union. The dispatcher's batch guard returns `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` rejections rather than throwing, so a malformed batch is retriable within the round budget. [[src/farmbench/tools/tool-codes.ts#ToolResultCode]] is a closed literal union over canonical, boundary, handler, and protocol codes, so a typo fails at compile time. [[src/farmbench/tools/registry-types.ts#ToolInvocationResult]] keeps handler codes loosely typed because engine helpers return `string`; [[src/farmbench/tools/tool-codes.ts#requireToolResultCode]] narrows them to the closed union at the dispatcher seam and rejects unregistered codes loudly. [[src/farmbench/tools/tool-codes.ts#canonicalToolCode]] normalizes aliases, and [[src/farmbench/tools/tool-codes.ts#classifyToolError]] maps thrown errors onto codes with a harness flag. Engine-emitted refusals such as `DUPLICATE_SPRAY` are registered in both the accepted union and the domain-rejection set so a completed-pass block stays a domain rejection instead of degrading into `HARNESS_ERROR`.

The union combines a small canonical error core with domain-specific result and notice codes returned by handlers. Program codes such as `PRACTICE_BEFORE_APPROVAL` and `PROGRAM_CONFLICT`, and insurance codes such as `CLAIM_LATE` and `INSURANCE_CLAIM_FILED`, are documented in [[information-programs#Information, programs, and insurance#Programs]] and [[information-programs#Information, programs, and insurance#Insurance]]. [[src/farmbench/tools/registry-types.ts#toolStatusForCode]] maps a code to the agent-visible `ok`/`queued`/`partial`/`rejected`/`error` status. When the invariant hub rejects a tool result, [[src/farmbench/runner/dispatcher.ts#invokeToolCore]] returns the dedicated canonical code `INVARIANT_VIOLATION` with the failing `domain` and per-domain `verdicts` in its data, so an agent can distinguish a hub/data fault from a malformed argument.

## Provider failures

Transport and HTTP errors are classified separately from farm-domain errors when a provider fails.

[[src/farmbench/providers/types.ts#ProviderError]] carries a stable code and retry hint, and [[src/farmbench/providers/types.ts#classifyProviderError]] maps status and message shapes. Retryability and retry-after drive [[providers#Retries, telemetry, and evidence]].

[[src/farmbench/providers/types.ts#ProviderErrorCode]] is a seven-value closed set: `NOT_CONFIGURED`, `AUTH`, `MODEL_NOT_FOUND`, `RATE_LIMIT`, `TIMEOUT`, `CONTEXT_OVERFLOW` and `UNKNOWN`. `classifyProviderError` maps HTTP 401/403 to `AUTH`, 404 to `MODEL_NOT_FOUND`, 429 to `RATE_LIMIT` and 408/504 to `TIMEOUT` — the retryable families — while a 400 carrying a context/token-limit message becomes `CONTEXT_OVERFLOW` and unmatched shapes fall through to non-retryable `UNKNOWN`. Its internal [[src/farmbench/providers/types.ts#readRetryAfterMs]] reads `retry-after` headers or `retryAfter`/`retry_after` fields, treating numbers above 1000 as milliseconds and smaller numbers as seconds, and also parses HTTP dates; [[src/farmbench/providers/types.ts#ProviderError]] clamps the stored delay to a non-negative rounded millisecond count. [[src/farmbench/providers/types.ts#redactProviderText]] strips configured secrets plus `sk-or-`, `sk-ant-`, `ghp_` and Bearer token shapes before a message is retained, so provider diagnostics never leak credentials.

Provider failures carry an `errorAttribution` field driven by the classified provider error code: [[src/farmbench/runner/failure-classification.ts#providerAttribution]] maps `CONTEXT_OVERFLOW` to agent, `NOT_CONFIGURED` to harness and the other codes to provider, using message heuristics only for `UNKNOWN`. [[src/farmbench/providers/session.ts]] retypes that result as [[src/farmbench/providers/types.ts#ProviderErrorAttribution]] (`attributableTo`, `rationale`) and records it in provider telemetry and in the day result on a `provider_failure` outcome.

## Validation boundaries

Validation happens at the boundary: catalog loads, tool args, provider payloads, and persisted reads.

[[src/farmbench/catalog/validate.ts#validateCatalogValue]] validates catalog data, [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] validates tool args, and [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] validates persisted state. Boundary failures become explicit rejections, never partial state.

[[src/farmbench/catalog/validate.ts#sharedAjv]] is a single `Ajv({ allErrors: true, strict: true })` instance for the whole project with compiled guards cached by schema identity; strict mode is deliberate because loosening it would silently accept unknown schema keywords. `validateCatalogValue` narrows `unknown` to `T`, so downstream call sites need no cast, and joins instance paths and messages into the thrown `FarmBenchValidationError`. [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] returns a structured `{ ok, issues }` result instead of throwing, refuses `dry_run` unless the tool advertises `acceptsDryRun`, and leaves tools without a declared schema permissive during the staged rollout. On the persistence seam, `parsePersistedState` checks only the load-bearing shape that readers depend on — clock ticks/year/day/phase, `finance.cashCents`, `ledger.postings`, land parcels, machinery and inventories — and raises `PersistedDataError` with codes `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH` or `ROW_HASH_MISMATCH`; [[src/farmbench/persistence/persisted-json.ts#parsePersistedScore]] reconciles `profitCents` against terminal minus opening NAV, and [[src/farmbench/persistence/persisted-json.ts#parsePersistedOutcome]] fails closed on an unknown outcome string.

Handler input guards return the same structured rejection instead of throwing: [[src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput]] and the storage/estimate guards return `{ state, code: 'VALIDATION_ERROR', data: { field?, reason } }` with the original state, so malformed agent arguments never reach [[src/farmbench/tools/tool-codes.ts#classifyToolError]] as a harness fault. Guards over persisted state or internal arithmetic keep throwing `TypeError`/`RangeError`, because those signal a programming or data fault rather than a retryable caller mistake.

Tool-schema rollout status is reported by [[src/farmbench/tools/input-schema-fallbacks.ts#toolSchemaStatus]] and [[src/farmbench/tools/input-schema-fallbacks.ts#schemaRolloutReport]]. [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] enforces it — rejecting a `permissive` tool — only under the explicit `FARMBENCH_STRICT_SCHEMAS=1` opt-in; without the flag the staged rollout stays permissive.

## Fallback warnings

Recoverable degradations are recorded as warnings rather than swallowed.

[[src/farmbench/core/fallback-warnings.ts#withFallbackWarnings]] scopes a warning sink to an attempt, and [[src/farmbench/core/fallback-warnings.ts#recordFallbackWarning]] records one. Warnings travel into manifests so degraded physics is visible.

[[src/farmbench/core/fallback-warnings.ts#FallbackWarning]] carries `code`, `source` and `message`, and the sink is an `AsyncLocalStorage<FallbackWarning[]>` scoped by `withFallbackWarnings` to one attempt's async context. `recordFallbackWarning` is deliberately a **no-op outside a scoped run**, so a pure helper can emit a fallback without threading a warning array through every signature — but a unit caller that skips `withFallbackWarnings` silently drops the evidence. That distinction is the point: a fallback is a recoverable degradation that must be disclosed, not a rejected call, so it must never degrade into a domain error or be swallowed.

## Harness faults

Typed, bounded records rather than loose unknown values represent harness faults.

[[src/farmbench/core/errors.ts#HarnessFault]] captures where a fault occurred and a bounded message/stack. [[src/farmbench/core/errors.ts#harnessFaultFrom]] normalizes thrown values and [[src/farmbench/core/errors.ts#appendHarnessFault]] keeps the list under [[src/farmbench/core/errors.ts#MAX_HARNESS_FAULTS]]. These records flow into attempt manifests as diagnostic evidence. [[src/farmbench/core/errors.ts#errorMessage]] is the single audited `unknown`-to-`string` extraction shared by fault records, error classification, and handler rejections, so a thrown non-`Error` never becomes `undefined`.

[[src/farmbench/core/errors.ts#MAX_HARNESS_FAULTS]] caps the retained list at 32 and drops the oldest first; [[src/farmbench/core/errors.ts#MAX_HARNESS_FAULT_MESSAGE_CHARS]] bounds each message to 2,048 characters and `harnessFaultFrom` truncates stacks to 1,024. [[src/farmbench/core/errors.ts#harnessFaultFrom]] stamps the fault with the `at` site, and `appendHarnessFault` enforces the cap on every append. The two caps keep a crashing attempt auditable without letting an adversarial thrown object bloat the artifact, while the `at` stamp preserves where the fault originated.

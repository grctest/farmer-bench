# Code quality hardening

Snapshot of the correctness, boundary, gate, and API changes implemented from the read-only code-quality audits. These are current implemented behaviors, not proposals.

## Error handling and trust boundaries

Agent-controlled input failures now surface as typed validation errors rather than harness faults, while genuine invariant failures still fail attempts.

- Tool handlers throw [[src/farmbench/core/errors.ts#ToolInputError]] for bad agent arguments; `classifyToolError` maps it to `VALIDATION_ERROR` and `harness: false`. Raw `RangeError`/`TypeError` remain `HARNESS_ERROR` so programming faults are not disguised.
- Every caught value is normalized through [[src/farmbench/core/errors.ts#errorMessage]]; harness fault messages are bounded by `MAX_HARNESS_FAULT_MESSAGE_CHARS`. Result-code narrowing uses the `isKnownToolCode` predicate, and `envelope()` returns checked `ok` arms.
- Catalog loaders surface `FarmBenchValidationError`, generated-tool dispatch enforces typed argument fragments, and persisted reads re-run [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] before returning trusted state.

## Determinism and canonical shape

The scoring path keeps wall-clock timing and environment evidence out of canonical hashes while keeping the immutable-state contract intact.

- [[src/farmbench/providers/types.ts#classifyProviderError]] preserves an already-typed `ProviderError` (including `retryable` and `retryAfterMs`) at the session seam; an optional injected clock makes HTTP-date retry hints testable without changing callers.
- [[src/farmbench/season/manifests.ts#attemptContentHash]] hashes an explicit scored-core projection: `latencyMs`, `attemptWarnings`, `telemetryErrors`, `observerErrors`, and `contextError` are evidence only and no longer change `contentHash`/`archiveSeal`.
- State updates omit absent optional keys instead of writing `undefined` values, so `snapshot()` and `stateHash()` cannot throw on the newborn-expiry or molt-recovery branches. [[src/farmbench/engine/system-seed.ts#systemSeed]] is the single dependency-free seed resolver for tick systems.

## Gates and verification

Static gates were broadened without weakening any existing invariant, and the check chain now includes an API barrel consistency gate.

- The architecture gate exports a shared layer table; the cycle gate detects dynamic `import()`/`require()` edges; the orphan walk covers all source layers; the floating-promise gate flags async callbacks passed to promise-ignoring APIs.
- Generated-tool dispatch type-checks known arguments and is closed only where a complete per-tool key catalog exists; legacy snake_case keys still reach handlers through the existing alias normalizer.
- Tool error docs, public API barrel grouping, and test-spec counts were reconciled with the implemented behavior. All 15 individual gates are green; the full suite has one pre-existing exploit-probe fixture failure unrelated to these changes.

## Public API

The curated engine surface is now consistent across its two entry points.

- Seven livestock stress helpers and the advisory helpers are reachable from both `public-engine.ts` and the package root; the generated manifest pins 1007 runtime exports.
- `api:barrels` fails when the engine entry points diverge or the ops surface leaks outside the root. The manifest remains runtime-only; exported types are documented through TypeDoc.

## Deferred work

Larger structural and behavior-changing proposals were deliberately left as documented proposals rather than landed in this pass.

- Not applied: file/function-size module splits, provider timeout consolidation, explicit-versus-implicit `standard` ruleset unification, deterministic-by-default CLI seeding, hot-path cache/buffer optimizations, and the API/persistence-boundary renames.
- Not applied: broad backlink coverage across zero-backlink modules, the full 1,676-comment boilerplate triage, and the generated-tool closed-schema unification until a complete per-tool key catalog exists.

# Code quality hardening

Snapshot of the correctness, trust-boundary, gate and public-API hardening currently implemented in the codebase. Every item below describes present behavior in code and tests, not a proposal.

The through-line is classification: agent-controlled bad input is rejected as typed validation evidence, internal faults still fail the attempt, and integrity gates still fail closed. See [[error-model#Error model]] and [[public-api#Public API and runtime]] for the surrounding contracts.

## Error handling and trust boundaries

Agent-controlled input failures now surface as typed validation errors rather than harness faults, while genuine invariant failures still fail attempts.

- Tool handlers throw [[src/farmbench/core/errors.ts#ToolInputError]] for bad agent arguments; `classifyToolError` maps it to `VALIDATION_ERROR` and `harness: false`. Raw `RangeError`/`TypeError` remain `HARNESS_ERROR` so programming faults are not disguised.
- Every caught value is normalized through [[src/farmbench/core/errors.ts#errorMessage]]; harness fault messages are bounded by `MAX_HARNESS_FAULT_MESSAGE_CHARS`. Result-code narrowing uses the `isKnownToolCode` predicate, and `envelope()` returns checked `ok` arms.
- Catalog loaders surface `FarmBenchValidationError`, generated-tool dispatch enforces typed argument fragments, and persisted reads re-run [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] before returning trusted state.

[[src/farmbench/tools/tool-codes.ts#classifyToolError]] also covers two branches the bullets above do not name: any other typed `FarmBenchError` keeps its own stable `code`, and an unexpected `TypeError`/`RangeError` is treated as a programming fault (`harness: true`) because boundary parsers are expected to throw `ToolInputError` explicitly. [[src/farmbench/core/errors.ts#MAX_HARNESS_FAULT_MESSAGE_CHARS]] caps retained fault text at 2,048 characters and [[src/farmbench/core/errors.ts#MAX_HARNESS_FAULTS]] keeps at most 32 faults, oldest dropped first. Callers branch on the closed code vocabulary in [[src/farmbench/core/errors.ts#ERROR_CODES]], never on message text.

## Determinism and canonical shape

Scored canonical hashes exclude wall-clock timing, while a separate portable digest makes scored outcomes recomputable across machines without altering the operator-local seal.

- [[src/farmbench/providers/types.ts#classifyProviderError]] preserves an already-typed `ProviderError` (including `retryable` and `retryAfterMs`) at the session seam; an optional injected clock makes HTTP-date retry hints testable without changing callers.
- [[src/farmbench/season/manifests.ts#attemptContentHash]] hashes an explicit scored-core projection: `latencyMs`, `attemptWarnings`, `telemetryErrors`, `observerErrors`, and `contextError` are evidence only and no longer change `contentHash`/`archiveSeal`. The local seal still binds `archivePath` (an operator-local absolute path), `archiveDigest`, `harnessError`, `harnessErrors`, `warnings`, `operatorTelemetry` and `seed`, so identical scored outcomes with different diagnostics seal differently and a local seal is not recomputable on another `dataDir` or machine. Cross-machine recomputation now comes from a separate portable companion digest, not from changing that seal: [[src/farmbench/runner/results.ts#portableProvenanceFields]] projects only stable scored fields (plus stable publication fields under `provenance`), [[src/farmbench/runner/results.ts#portableProvenanceHash]] canonical-hashes that projection, and [[src/farmbench/runner/run-provenance.ts#portableProvenanceView]] exposes `{ portableSeal, scoredFields }`. Every existing digest stays byte-identical — no canonical-version change and no golden regeneration.
- State updates omit absent optional keys instead of writing `undefined` values, so `snapshot()` and `stateHash()` cannot throw on the newborn-expiry or molt-recovery branches. [[src/farmbench/engine/system-seed.ts#systemSeed]] is the single dependency-free seed resolver for tick systems.

The concrete mapping in [[src/farmbench/providers/types.ts#classifyProviderError]] is HTTP 401/403 → non-retryable `AUTH`, 404 → `MODEL_NOT_FOUND`, 429 → retryable `RATE_LIMIT`, 408/504 → retryable `TIMEOUT`, and 400 with a context/token-limit message → `CONTEXT_OVERFLOW`, with text-pattern matching before the `UNKNOWN` fallback. It also reads `Retry-After` against an injected `nowMs`, so HTTP-date hints are testable without wall-clock dependence. [[src/farmbench/season/manifests.ts#sealManifestContentHashes]] sorts attempts by `runId` before hashing their content hashes into one `archiveSeal`, so attempt order cannot change the bundle binding. See [[provenance-integrity#Provenance and integrity#Manifest and result sealing]].

## Gates and verification

Static gates were broadened without weakening any existing invariant, and the check chain now includes an API barrel consistency gate.

- The architecture gate exports a shared layer table; the cycle gate detects dynamic `import()`/`require()` edges; the orphan walk covers all source layers; the floating-promise gate flags async callbacks passed to promise-ignoring APIs.
- Generated-tool dispatch type-checks known arguments and is closed only where a complete per-tool key catalog exists; legacy snake_case keys still reach handlers through the existing alias normalizer.
- Tool error docs, public API barrel grouping, and test-spec counts were reconciled with the implemented behavior. Not all gates are green: `bun run check` now runs `arch` and `cycles` before the size gates and exits 1 at `cycles` on remaining engine import cycles, while `file-size` still fails on stale baselines. Refreshing baselines and repairing the remaining cycles are deferred repairs, not relaxed assertions; see [[design-decisions#Cycle-free module graph]]. The full suite also has one pre-existing exploit-probe fixture failure unrelated to these changes.

These are static checks run by `scripts/`, not runtime branches, so no tool call at evaluation time can bypass them. The generated-tool schema gate is deliberately partial: known arguments are type-checked but legacy snake_case keys still flow through the alias normalizer until a complete per-tool key catalog exists, which is why a `NOT_FOUND` from a generated tool can be a schema gap rather than a missing capability. Run-level integrity is checked at the seams in [[cli-and-operations#CLI and operations#Verification depth]] and [[runner-internals#Runner internals#Guards, limits, and validation]].

## Public API

The curated engine surface is now consistent across its two entry points.

- Seven livestock stress helpers and the advisory helpers are reachable from both `public-engine.ts` and the package root; the generated manifest pins 1,008 runtime exports.
- `api:barrels` fails when the engine entry points diverge or the ops surface leaks outside the root. The manifest remains runtime-only; exported types are documented through TypeDoc.

The two entry points are the package root and the curated engine facet, so a helper added to one without the other is a gate failure rather than a silent API difference. Because the generated manifest is runtime-only, exporting a type does not change the pinned count or the published contract; those are documented through TypeDoc instead. The barrel check is wired into the release path described in [[scripts-and-tooling#Scripts and tooling#Calibration and release]]. See [[public-api#Public API and runtime#API surface]] and [[api-barrels#API barrels]].

## Deferred work

Larger structural and behavior-changing proposals were deliberately left as documented proposals rather than landed in this pass.

- Not applied: provider timeout consolidation, explicit-versus-implicit `standard` ruleset unification, and the API/persistence-boundary renames. File/function-size module splits, deterministic-by-default CLI seeding and hot-path cache/buffer fixes were applied in a later pass; see [[lat.md/design-decisions#Design decisions#Determinism first]] and [[lat.md/runner-internals#Runner internals#Turn transcripts]] for their current contracts.
- Not applied: broad backlink coverage across zero-backlink modules, the full 1,676-comment boilerplate triage, and the generated-tool closed-schema unification until a complete per-tool key catalog exists.

The currently observable gaps explain why each remains open: provider timeouts are centralized in [[src/farmbench/providers/transport.ts#DEFAULT_PROVIDER_TIMEOUT_MS]] at 120,000 ms rather than consolidated per adapter, CLI seeding now defaults to deterministic seed `1` in [[src/farmbench/settings.ts#resolveSeed]] with `random` opt-in only, and generated dispatch normalizes aliased keys before validation. Ruleset parsing still accepts both `standard` and `realism_v1` as distinct ids in [[src/farmbench/cli/commands/run.ts#runRunCommand]], and the engine keeps its small `systemSeed` resolver as a single dependency-free default. This section records measured gaps in the present code, not instructions to implement them.

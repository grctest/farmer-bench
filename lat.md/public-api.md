# Public API and runtime

The package exposes a curated API surface, version constants, settings, and structured logging.

External consumers and generated docs bind to the `public/` barrels, not internal modules, so refactors stay safe. See [[architecture#Module layers]] for the internal boundaries.

Only the `public/` facet barrels and the two routers are supported entry points; internal modules may move as long as the generated export list stays stable. [[src/farmbench/api-manifest.json]] is the machine-readable pin: the manifest generator compares sorted runtime export names and a canonical fingerprint against the checked-in file, while a read-only barrel gate compares the root, engine-only and operational export sets so reciprocal drift cannot ship. TypeDoc consumes the same barrels for generated docs. This keeps provenance fields such as `cliRunnerIdentity` meaningful across refactors.

## API surface

Top-level barrels re-export engine, tools, runner, season, persistence, and validity facets.

[[src/farmbench/index.ts]] re-exports the public barrels, and [[src/farmbench/ops-surface.ts]] exposes operational facets for the CLI. [[src/farmbench/public/engine.ts]] and [[src/farmbench/public/season.ts]] group their domains, while [[src/farmbench/api-manifest.json]] pins the generated runtime export names; exported types are documented via TypeDoc.

[[src/farmbench/index.ts]] re-exports eleven `public/` facets (catalog, config, core, engine, ops-config, persistence, providers, runner, season, tools and validity) and nothing else, while [[src/farmbench/ops-surface.ts]] is a separate router over the five `ops-*` facets for CLI consumers. [[src/farmbench/public/season.ts]] is a one-line re-export of `ops-season.ts`, showing how thin the generated facets are — they are export lists, not implementations. Because the manifest pins names, adding a symbol to a barrel without regenerating the manifest is a contract change, not a harmless refactor.

The generated ops-validity barrel [[src/farmbench/public/ops-validity.ts]] now exports [[src/farmbench/validity/capabilities.ts#authorityLivenessGate]] and [[src/farmbench/validity/production-verifiers.ts#verifyPortableSeal]] alongside the evidence builders from [[src/farmbench/validity/evidence.ts]], the baseline-gate helpers, and the gate helpers [[src/farmbench/validity/gates.ts#authorityEvidenceValid]], [[src/farmbench/validity/gates.ts#portableSealsEvidenceValid]], [[src/farmbench/validity/gates.ts#isStrictReleaseProfile]] and [[src/farmbench/validity/gates.ts#STRICT_RELEASE_GATE_IDS]]. An export makes a helper reachable, not authoritative: reachability still does not imply settlement authority. Readers should consult the published authority classification — counts by class, `unwired` and `advisoryNoCaller` paths, and a grep-verified count — documented in [[validity#Publication and validity#Authority evidence]].

## Tool envelopes

Public tool responses are discriminated unions so consumers narrow outcomes without casts.

[[src/farmbench/runner/dispatcher.ts#ToolEnvelope]] discriminates on `ok`: the failed branch carries [[src/farmbench/runner/dispatcher.ts#ToolFailureData]] while the successful branch keeps the caller-supplied `TData` (default `unknown`). [[src/farmbench/runner/dispatcher.ts#isSuccessfulEnvelope]] and [[src/farmbench/runner/dispatcher.ts#isFailedEnvelope]] narrow for filter and every call sites. These are published through [[src/farmbench/public/ops-runner.ts]], while [[src/farmbench/api-manifest.json]] pins the generated runtime export names.

Every envelope also carries `status`, a `ToolResultCode`, `stateHash`, `navCents`, `roundsUsed`/`roundsLeft` and optional `phaseClosed` and round-budget-low `advisory` fields, so callers see phase and budget state alongside success. The failed branch intersects the caller's `TData` with [[src/farmbench/runner/dispatcher.ts#ToolFailureData]], whose `reason`, `message`, `tool`, `issues[]` and `harness` flags distinguish validation errors from harness faults without casts. Sessions also keep a per-session idempotency map of envelopes, so replaying an identical call is safe.

## Versioning

Version and schema constants identify engine builds in provenance.

[[src/farmbench/version.ts#VERSION]] is the package version and [[src/farmbench/version.ts#ENGINE_VERSION]] is recorded in result provenance. [[src/farmbench/version.ts#SCHEMA_VERSION]] versions persisted artifact shapes.

All three constants currently hold small, hand-bumped values: [[src/farmbench/version.ts#VERSION]] and [[src/farmbench/version.ts#ENGINE_VERSION]] are `0.1.1`, and [[src/farmbench/version.ts#SCHEMA_VERSION]] is `1`. Changing the engine version changes replay hashes, so attempt settlement stamps it into result provenance as `engineBuildHash` and into `cliRunnerIdentity` as `farmbench <version>` ([[src/farmbench/season/attempt.ts]]). The schema version gates migrations: [[src/farmbench/persistence/run-store.ts#openRunStore]] refuses a database newer than the supported version, and a legacy store must be migrated before read-only access.

## Settings

Environment settings are resolved once and validated, never read mid-run.

[[src/farmbench/settings.ts#FarmBenchSettings]] is the resolved shape, and [[src/farmbench/settings.ts#loadSettings]] validates environment input. [[src/farmbench/settings.ts#resolveSeed]] and [[src/farmbench/settings.ts#resolveRunSettings]] derive per-run values such as seed mode and concurrency.

[[src/farmbench/settings.ts#loadSettings]] validates `FARMBENCH_*` variables (plus `OPENROUTER_API_KEY`) through a TypeBox schema with `additionalProperties: false`, then resolves an absolute `dataDir` (platform default, XDG on Linux) and normalizes the Ollama URL — rejecting credentials, query strings and fragments. Defaults are seedMode `fixed`, logLevel `info`, maxParallelRuns `1`, and `validateAlways` only when `FARMBENCH_VALIDATE=always`. [[src/farmbench/settings.ts#resolveSeed]] returns the fallback `'1'` in fixed mode and a fresh UUID otherwise, so the `fixed` default makes an unpinned run reproducible (it reuses the fallback seed); only `FARMBENCH_SEED_MODE=random` makes it non-reproducible. [[src/farmbench/settings.ts#resolveRunSettings]] layers CLI overrides over settings and finally defaults observability `full`, perturbation `baseline` and stance `pragmatist`, yielding a fully populated [[src/farmbench/settings.ts#ResolvedRunSettings]].

## Logging

Structured logs carry context and redact configured credentials.

[[src/farmbench/logging.ts#createLogger]] builds a [[src/farmbench/logging.ts#StructuredLogger]] with level filtering, and redaction keeps provider keys out of diagnostics.

A severity table maps debug/info/warn/error to 10/20/30/40, and `createLogger` emits one JSONL line per enabled call with a timestamp, level and message, optionally correlating `run_id`, `day`, `phase`, `tool` and `request_id` via [[src/farmbench/logging.ts#LogContext]]. Configured secrets are replaced in the message and every string context field before the sink sees them, and emission is best-effort: a throwing `writeLine` is swallowed so logging can never change run behavior. Tests can inject [[src/farmbench/logging.ts#LoggerOptions]] to capture records without touching stderr.

# Public API and runtime

The package exposes a curated API surface, version constants, settings, and structured logging.

External consumers and generated docs bind to the `public/` barrels, not internal modules, so refactors stay safe. See [[architecture#Module layers]] for the internal boundaries.

## API surface

Top-level barrels re-export engine, tools, runner, season, persistence, and validity facets.

[[src/farmbench/index.ts]] re-exports the public barrels, and [[src/farmbench/ops-surface.ts]] exposes operational facets for the CLI. [[src/farmbench/public/engine.ts]] and [[src/farmbench/public/season.ts]] group their domains, while [[src/farmbench/api-manifest.json]] pins the generated runtime export names; exported types are documented via TypeDoc.

## Tool envelopes

Public tool responses are discriminated unions so consumers narrow outcomes without casts.

[[src/farmbench/runner/dispatcher.ts#ToolEnvelope]] discriminates on `ok`: the failed branch carries [[src/farmbench/runner/dispatcher.ts#ToolFailureData]] while the successful branch keeps the caller-supplied `TData` (default `unknown`). [[src/farmbench/runner/dispatcher.ts#isSuccessfulEnvelope]] and [[src/farmbench/runner/dispatcher.ts#isFailedEnvelope]] narrow for filter and every call sites. These are published through [[src/farmbench/public/ops-runner.ts]], while [[src/farmbench/api-manifest.json]] pins the generated runtime export names.

## Versioning

Version and schema constants identify engine builds in provenance.

[[src/farmbench/version.ts#VERSION]] is the package version and [[src/farmbench/version.ts#ENGINE_VERSION]] is recorded in result provenance. [[src/farmbench/version.ts#SCHEMA_VERSION]] versions persisted artifact shapes.

## Settings

Environment settings are resolved once and validated, never read mid-run.

[[src/farmbench/settings.ts#FarmBenchSettings]] is the resolved shape, and [[src/farmbench/settings.ts#loadSettings]] validates environment input. [[src/farmbench/settings.ts#resolveSeed]] and [[src/farmbench/settings.ts#resolveRunSettings]] derive per-run values such as seed mode and concurrency.

## Logging

Structured logs carry context and redact configured credentials.

[[src/farmbench/logging.ts#createLogger]] builds a [[src/farmbench/logging.ts#StructuredLogger]] with level filtering, and redaction keeps provider keys out of diagnostics.

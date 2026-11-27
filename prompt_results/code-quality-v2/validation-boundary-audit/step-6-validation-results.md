# Step 6 — Validation results

## Operator constraint

**Command-based validation was intentionally skipped per operator instruction.**
In accordance with the analysis-only / read-only assignment, the following were
NOT run:

- `bun`, `bun test`, `bun run catalog`, `bun run check`, benchmarks, CLI probes,
  or any other command-based validation;
- command-based `lat check` / `lat search`;
- any live model provider invocation.

All evidence in this audit comes from direct `Read`, `Grep`, `Glob` and the
read-only `lat_locate` / `lat_refs` / `lat_section` tools. The older
`code-quality/validation-boundary-audit/step-6-validation-results.md` describes
a previous run under different instructions; it was **not** reused as evidence
for the current state and no output from it is attached here.

## What was read instead

| Area | Files inspected |
|---|---|
| Design intent | `lat.md/error-model.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`, `lat.md/tool-domains.md`, `lat.md/persistence-formats.md`, `lat.md/runner-internals.md`, `README.md`, `CONTRIBUTING.md` |
| Catalog boundary | `catalog/validate.ts`, `catalog/loader.ts`, `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/calendar.ts`, `catalog/grain-handling.ts`, `catalog/management-zones.ts`, `catalog/ecosystem-markets.ts` + grep of all catalog `throw new` / `Bun.file().json()` sites |
| Tool boundary | `runner/tool-validation.ts`, `runner/dispatcher.ts` (all 1648 lines), `tools/registry-types.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`, `runner/limits.ts`, `runner/invoke-guards.ts`, `runner/phase-controller.ts`, `runner/session-snapshot.ts` |
| Provider boundary | `providers/types.ts`, `providers/session.ts` (dispatch section), `providers/openrouter.ts`, `providers/ollama.ts`, `providers/prompt.ts#parseToolCallsFromText` |
| Persisted boundary | `persistence/persisted-json.ts`, `persistence/snapshot-storage.ts`, `persistence/run-store.ts`, `persistence/run-manifest.ts`, `persistence/archive.ts`, `persistence/grid-snapshots.ts`, `season/manifests.ts`, `engine/state/invariants.ts`, `engine/scoring.ts` |
| Tests (read only) | `tests/unit/tools/boundary.test.ts`, `tests/unit/runner/invoke-batch-rollback.test.ts`, `tests/unit/persistence/persisted-json-boundaries.test.ts`, `tests/unit/providers/provider-paths.test.ts`, `tests/unit/providers/openrouter-ollama-parity.test.ts` |

## Consequence for confidence

- Static, source-verified claims in this report are high confidence: every
  finding cites exact `file:line` in current source.
- Runtime claims (e.g. "call X currently returns code Y") are derived from
  control-flow reading, not execution, and should be confirmed when an
  implementation pass is authorized.
- Static gates (lint, types, arch, catalog validation, `lat check`) have not
  been run; their status is **unknown** for this audit, not passing.
- No code, test, config, schema, `lat.md/`, README, CONTRIBUTING, generated
  file, or golden fixture was modified.

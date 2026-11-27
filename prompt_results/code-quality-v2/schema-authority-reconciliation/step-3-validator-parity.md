# Step 3 — Validator parity

**Source-verified**:

- `src/farmbench/catalog/validate.ts:18` — `export const sharedAjv = new Ajv({ allErrors: true, strict: true })`. A project-wide grep for `new Ajv` returns this single line; no per-module instances remain.
- `catalog/validate.ts#validateCatalogValue` compiles via `sharedAjv.compile<T>(schema)` with an identity-keyed `compiled` Map (lines 20-37).
- `runner/tool-validation.ts#validateToolArgs` compiles via `sharedAjv.compile(schema)` with its own identity-keyed `TOOL_ARG_VALIDATORS` Map (lines 15-16, 58-62). Same options, **separate cache** — the same schema object can be compiled twice, costing memory but not changing results.
- `runner/results.ts:374-382` compiles `RunResultRecordSchema`, `LeaderboardSchema`, `ResultProvenanceSchema`, `SealedRunResultRecordSchema` through `sharedAjv`.
- TypeBox schemas in `results.ts` use `additionalProperties: false` at every object level (lines 108-294), matching the strict catalog discipline.

## Bracket-access handling

`validateToolArgs` detects `dry_run` before schema compile via `asRecord(args)['dry_run'] === true` (line 43) and rejects it when the tool does not accept dry runs; `hasValidArgShape` (lines 74-77) accepts only non-array objects. Catalog validation uses `error.instancePath || '/'` and `error.message ?? 'is invalid'` (validate.ts:41-47); tool validation uses `issue.instancePath ?? '/'` and `issue.message ?? 'invalid'` (tool-validation.ts:64-69). The two format defaults differ in wording but both are non-empty and both fail closed; no value passes because of the difference.

## Parity gap

Ajv options are identical everywhere, but **closedness is not**: `validationSchemaFor(domain)` defaults to open (step 2.1). `registry.ts#exportToolSchemas` publishes closed schemas. Strict Ajv options do not imply `additionalProperties: false`, so "strict everywhere" is true while "closed everywhere" is false.

## Verdict

Validator parity is **source-verified for options**; the remaining discrepancy is schema content ownership, not Ajv configuration. No fix to Ajv options is proposed — relaxing or tightening `strict` would change behavior.

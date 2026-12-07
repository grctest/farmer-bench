# Findings and fixes (ranked)

Counts: Critical 0, High 0, Medium 1, Low 3.

## SCH-01 (Medium) Dispatch schema accepts every tool's keys

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts#validationSchemaFor` (238-257), `VALIDATION_ARG_KEYS` (426-441), assignment at 616-638.
- Why: generated tools validate against the global key union with `additionalProperties: false`, so a wrong-tool key such as `herdId` on `spray_field` passes dispatch while the per-tool provider schema rejects it. Handlers ignore the extra key, so it is silently accepted.
- Exact fix: build `validationInputSchema` properties from `fallbackArgKeysFor(tool.name)` (plus the `allOf` required clauses) instead of the global union; keep the broad union only for genuinely permissive legacy tools.
- Regression: positive - a cross-tool key is rejected with `VALIDATION_ERROR` at its path; negative - every key in the tool's own provider schema still passes.

## SCH-02 (Low) Attestation ignoredArgs are computed but never disclosed

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/tool-validation.ts` (66-94, 111); `src/farmbench/runner/dispatcher.ts` (161-186, 1273-1283).
- Why: `validateToolArgs` returns `ignoredArgs`, but dispatch reads only `ok`; the later guard covers price keys only. `grade`, `moisturePct` and `healthPct` can be silently ignored.
- Exact fix: merge `validatedArgs.ignoredArgs` into the envelope data on success (and rejection), and extend `assertSourceDerivedArgs` or replace it with that merge.
- Regression: positive - a call with `grade` returns `ignoredArgs: ['grade']`; negative - a call without attestations is unchanged.

## SCH-03 (Low) Duplicate DRY_RUN_DOMAINS authority

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts` (214-226) and `src/farmbench/tools/input-schema-fallbacks.ts` (317-329).
- Why: two copies of the same set; the fallback export has no importer. Divergence would desynchronize the advertised `dry_run` property from `toolAcceptsDryRun`.
- Exact fix: delete the fallback copy and import the registry set, or move the set to one shared module.
- Regression: positive - a test asserts both schema and `toolAcceptsDryRun` agree for every domain; negative - no behavior change today.

## SCH-04 (Low) Fallback schemas do not bound string or array sizes

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (1408-1431), `TYPED_TOOL_ARGS` (1183-1406).
- Why: untyped keys accept `{ not: { type: 'null' } }` and most typed keys have no `maxLength`/`maxItems`, so oversized strings and arrays pass the boundary.
- Exact fix: apply default `maxLength` (e.g. 2,000) and `maxItems` (e.g. 256) in `toolArgSchema` unless a key declares its own bound, matching the state caps.
- Regression: positive - an oversized `notes` string or `documents` array is rejected; negative - normal-size values pass.

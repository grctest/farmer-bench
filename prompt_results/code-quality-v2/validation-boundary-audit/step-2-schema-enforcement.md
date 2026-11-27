# Step 2 — Check schema enforcement

Question: does each entry point validate against a closed schema and reject
unknown/out-of-range values with a typed error? Answers are source-derived.

## 2.1 Catalog loads

- The intended seam is `catalog/validate.ts#validateCatalogValue:28-49`:
  compiles once per schema object with the shared
  `sharedAjv = new Ajv({ allErrors: true, strict: true })` (`:18`, cache at
  `:20`), narrows `unknown` → `T` via the Ajv type guard (`:38-40`), and throws
  `FarmBenchValidationError` with Ajv details (`:41-48`).
- `catalog/schemas.ts` uses TypeBox with `additionalProperties: false` on
  object schemas throughout (e.g. `ProvenanceSchema:17-23`,
  `CropDefinitionSchema:152-242`, `CropCatalogSchema:245-250`) and closed
  literal unions for enums (`CROP_IDS:43-70`, `SourceSchema:4-9`). Ranges are
  declared (e.g. `month 1..12`, `day 1..31` at `:25-31`).
- `readCatalogJson` (`catalog/validate.ts:52-61`) wraps `Bun.file().json()` and
  rethrows `FarmBenchValidationError` on parse failure.
- **Gap (F-01):** ~20 loaders still call raw `Bun.file(...).json()` instead of
  the wrapper (e.g. `catalog/crops.ts:23`, `management-zones.ts:20`,
  `ecosystem-markets.ts:20`, `events.ts:11`, `labour.ts:11`, `water.ts:12`,
  `realism.ts:21`). Two loaders bypass `validateCatalogValue` entirely and
  compile directly with `sharedAjv`, throwing raw `TypeError` on schema failure
  (`management-zones.ts:8-12,28-36`; `ecosystem-markets.ts:8-12,28-36`).
  Cross-reference and range checks across the catalog layer also throw raw
  `TypeError`/`RangeError` (`catalog/loader.ts:400-416`, `crops.ts:31,77,97`,
  `events.ts:49-77`, `markets.ts:31-77`, `water.ts:49-100`). Result: catalog
  corruption is not reliably a typed `VALIDATION_ERROR` rejection.

## 2.2 Tool arguments

- The advertised provider schema is closed and typed:
  `tools/registry.ts#fallbackInputSchema:239-253` sets
  `additionalProperties: false`; `exportToolSchemas:580-639` explicitly
  documents and enforces that every non-placeholder tool has a closed schema
  (`:602-608`). Hand-written schemas are also closed
  (`tools/registry/observe.ts:294-301, 349-356, 378-385, 403-410`).
- `runner/tool-validation.ts#validateToolArgs:39-71` shares the strict Ajv
  instance (`:1,58-62`), rejects unsupported `dry_run` (`:43-53`), and returns
  structured issues (`:64-70`). `hasValidArgShape:74-77` requires a JSON object
  (null/undefined mean "no arguments").
- The dispatcher enforces shape and schema before any handler runs
  (`dispatcher.ts:1154-1179`). Aliases are mirrored only afterwards
  (`dispatcher.ts:1387`, `registry-types.ts#normalizeToolArgKeys:274-315`).
- **Gap (F-03):** generated tools without `REQUIRED_TOOL_ARGS` receive an
  **open** validation schema: `tools/registry.ts#validationSchemaFor:217-237`
  applies `additionalProperties: false` only when `closed=true`, and
  `TOOL_REGISTRY:403-410` calls it with the default `false` for most tools. It
  also prefers this open schema over the closed advertised one
  (`tool-validation.ts:54`). Unknown keys are therefore accepted at dispatch.
  `input-schema-fallbacks.ts#toolArgSchema:803-819` types many keys but falls
  through to `{}` (`:818`), and permissive readers default wrong types
  (`registry-types.ts#numberArg:318-325`, `#stringArg:171-174`). This is a
  partial fix of the prior audit's F-01: properties are typed now, but the
  schema is still open. `lat.md/tool-domains.md#Schema fallbacks:35` documents
  the tolerance for aliases, but the tolerance currently extends to arbitrary
  unknown keys.

## 2.3 Provider payloads

- Text channel: `providers/prompt.ts#parseToolCallsFromText:682-729` structural
  parse (JSON object, `calls` array or single object, non-empty string `name`,
  object `args`, optional string `callId`) with a `parseError` string on each
  failure (`:693,705,709,718`). Tested at
  `tests/unit/providers/provider-paths.test.ts:467-489`.
- Native channel: `openrouter.ts#normalizeToolCalls:267-288` and
  `ollama.ts#normalizeToolCalls:221-241` coerce unknown wire values with
  `asRecord`, accept either `name`/`function.name`, and parse JSON-string
  arguments with `parseArguments` (`:290-298` / `:243-251`).
- **Gap (F-02):** there is no closed schema or explicit rejection at the native
  boundary. A call with no usable name is skipped (`openrouter.ts:282`,
  `ollama.ts:236`) — a malformed payload is neither rejected nor reported; a
  malformed JSON argument string passes through as a raw string
  (`openrouter.ts:296`, `ollama.ts:249`) and is only rejected much later by
  `hasValidArgShape` (`dispatcher.ts:1156-1168`). `session.ts:834-840` sets
  `responseEvidence.malformed` from text parsing only, so native malformed
  payloads are not counted (`session.ts:837`).
- Downstream safety: every surviving call is revalidated by `invokeBatch`
  (`session.ts:844`) and the dispatcher gates above, so no unvalidated payload
  reaches a handler. The defect is loss of explicit rejection/malformed signal,
  not unvalidated handler execution.

## 2.4 Persisted reads

- `persisted-json.ts` provides structural guards: `requireRecord:38-46`,
  `requireArray:48-56`, `requireFiniteNumber:58-66`, `decodeJsonArtifact:69-78`
  (typed `PersistedDataError`), `parsePersistedState:82-138`,
  `parsePersistedScore:141-176`, `parsePersistedToolCalls:179-190`,
  `parsePersistedOutcome:193-207`.
- `parseSnapshotRow` (`snapshot-storage.ts:328-350`) adds hash verification
  (`:335-342`) and calls `assertStateInvariants` (`:343-348`), whose ~60 checks
  are defined at `engine/state/invariants.ts:89-149`. This is a genuine fix of
  the prior audit's F-03 for the main snapshot read path.
- **Gaps:** `parsePersistedState` itself still ends in `as FarmState`
  (`:137`) and is used without invariants by migration backfills
  (`run-store.ts:916-922,945-948,967-972`) — F-09. `parsePersistedScore`
  narrows `outcome` only to "non-empty string" (`:169-174`) despite
  `FarmScoreBreakdown.outcome` being `FarmOutcome` (`engine/scoring.ts:718`)
  and a ready `parsePersistedOutcome` guard (`:193-207`) — F-04. Grid snapshots
  use an unchecked cast (`grid-snapshots.ts:97-100`) — F-05. Transcript
  `error_code` is returned raw (`run-store.ts:540-549`) — F-06.

## 2.5 Summary

| Boundary | Closed schema? | Typed rejection? | Status |
|---|---|---|---|
| Catalog | Yes in `schemas.ts`, but ~20 raw JSON reads bypass the typed wrapper | Mixed: `validateCatalogValue` typed; many loaders/cross-refs throw `TypeError`/`RangeError` | GAP (F-01) |
| Tool args | Advertised closed; dispatch open for most generated tools | Yes at dispatcher (VALIDATION_ERROR) | PARTIAL (F-03) |
| Provider payloads | Text structurally parsed; native normalized without schema | Text: `parseError`; native: silent drop / late dispatch reject | GAP (F-02) |
| Persisted reads | Shape + hash + (snapshot) invariants | Mostly `PersistedDataError`, but manifest/archive/grid/score seams inconsistent | PARTIAL (F-04/F-05/F-06/F-09) |

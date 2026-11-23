# Step 5 — Malformed-input test coverage and proposed fixed-seed additions

Existing tests were read and a targeted subset was executed (step 6). No test
file was modified; additions below are **proposals**.

## Existing coverage (source verified)

| Boundary | Test file | What it covers |
|---|---|---|
| Catalog validator | `tests/unit/catalog/validate.test.ts:26-61` | valid typed decode; mismatch → catchable `FarmBenchValidationError`; `parseEventsCatalog` surfaces stable code |
| Catalog loaders | `tests/unit/catalog/{loader,calendar,crops,products,grain-handling,labour,markets,cross-references,source-register}.test.ts` | shipped data, duplicates, cross-refs, ranges (mostly via raw throws — F-02) |
| Tool shape/schema | `tests/unit/tools/boundary.test.ts:109-181` | non-object args; missing/mistyped/unknown fields on `reorder_work_order`/`pause_work_order`; snake_case alias accepted; exported schema matches dispatcher schema for declared tools |
| Registry-wide malformed sweep | `tests/unit/tools/boundary.test.ts:183-210` | every tool invoked with two malformed payloads; only asserts no unregistered code (not `HARNESS_ERROR` — F-04) |
| Error classification | `tests/unit/tools/boundary.test.ts:44-107` | domain code preservation, raw `RangeError`/`TypeError` → `HARNESS_ERROR`, `ToolInputError` → `VALIDATION_ERROR`, legacy aliases, dynamic-code guard |
| Schema vocabulary/expressibility | `tests/unit/tools/schema-handler-parity.test.ts:28-248`; `tool-arg-keys.test.ts`; `wave-a-schema-fallbacks.test.ts` | critical args present; typed fragments; `dry_run` gating; all handler-read keys in vocabulary |
| Payload limits | `tests/unit/runner/dispatcher-payload.test.ts:41-60` | >64 KiB → `PAYLOAD_TOO_LARGE`; at-limit accepted |
| Batch rollback | `tests/unit/runner/invoke-batch-rollback.test.ts:17-136` | failed batch restores state/transcript/day-logs/snapshots; grid usable after rollback; successful batch keeps transcript |
| Persisted reads | `tests/unit/persistence/integrity.test.ts:59-126` | tampered `state_json` → `STATE_HASH_MISMATCH`; `{"clock":{}}` → `PersistedDataError` |
| Provider boundary | `tests/unit/providers/session-prompt-boundary.test.ts`; `session-schema-parity.test.ts` | prompt/parse boundary and schema parity |

Targeted run result: **55 pass / 0 fail / 1709 assertions** across 10 files
(details in step 6).

## Gaps in existing coverage

1. No test asserts that a **generated** tool rejects an unknown key or a
   mistyped value *at dispatch* (only advertised-schema presence is tested).
   This is the blind spot behind F-01.
2. No test asserts that catalog loaders throw a **typed** error for malformed
   JSON (only `parseEventsCatalog`, which uses `validateCatalogValue`, is
   asserted in `validate.test.ts:53-61`).
3. No test asserts that malformed args across the registry never yield
   `HARNESS_ERROR` (the sweep checks code registration only).
4. No persisted-read test supplies a shape-valid but **invariant-invalid**
   snapshot (negative cash, duplicate ids, broken ledger) — F-03.
5. Batch guard tests for `BATCH_TOO_LARGE` / `PHASE_ADVANCEMENT_NOT_FINAL`
   exist at the dispatcher unit level in other runner tests but are not grouped
   with the boundary-specific set; the matrix below records their source-level
   behavior.

## Proposed fixed-seed tests (documentation only — do not apply in this task)

Each proposal names the file to extend, the fixed seed and the expected stable
code. Implementation is a later, separate request.

- **P-1 — generated-tool unknown key rejected at dispatch.** In
  `tests/unit/tools/boundary.test.ts`, with `createRun({ seed: 'boundary-generated-closed' })`,
  invoke a representative generated tool (e.g. `get_fields`, `manage_bees`)
  with `{ unexpected: true }` and assert `code === 'VALIDATION_ERROR'` and a
  non-empty `issues` array. Currently expected to **fail** until F-01 is fixed.
- **P-2 — generated-tool wrong type rejected at dispatch.** Same seed, pass a
  known numeric key as a string (e.g. `hours: 'x'`) and assert
  `VALIDATION_ERROR` rather than a handler default. Currently expected to fail.
- **P-3 — aliases still accepted after normalization.** With
  `seed: 'boundary-alias'`, send snake_case `field_id`/`lot_id` to tools whose
  closed schema includes them and assert the handler sees the camelCase value
  (extends `boundary.test.ts:155-161`). Guards against "fixing" F-01 by
  rejecting persisted aliases.
- **P-4 — catalog typed errors.** In `tests/unit/catalog/validate.test.ts`,
  add cases for `parseCalendarCatalog`, `parseHumanBaselineCatalog` and
  `parseGrainHandlingCatalog` with malformed objects, asserting
  `toBeInstanceOf(FarmBenchValidationError)` and `code === 'VALIDATION_ERROR'`.
  Currently expected to fail (F-02).
- **P-5 — malformed inputs never classified as harness faults.** Extend the
  registry-wide throw sweep (`boundary.test.ts:184-209`) with a third payload
  containing wrong-typed scalars and assert `result.code !== 'HARNESS_ERROR'`
  for every tool. Currently expected to surface any raw-throw handlers (F-04).
- **P-6 — oversized batch and misplaced phase advance.** In
  `tests/unit/runner/invoke-batch-rollback.test.ts`, with
  `seed: 'batch-guards'`, call `invokeBatch` with 13 calls → single
  `BATCH_TOO_LARGE` envelope and unchanged clock/round counters; call with
  `[{name:'end_phase'}, {name:'get_observation'}]` → `PHASE_ADVANCEMENT_NOT_FINAL`
  and no mutation.
- **P-7 — corrupt persisted JSON variants.** In
  `tests/unit/persistence/integrity.test.ts`, write snapshots with: (a) invalid
  JSON text, (b) missing `clock`, (c) `phase: 'someday'`, (d) valid shape but
  negative `finance.cashCents` / duplicate field ids. Assert (a)-(c) already
  throw `PersistedDataError`; (d) should throw after F-03 adds invariant checks
  on read. Hash backfill must be handled so shape errors are isolated from hash
  errors (use `state_hash = NULL` as `:115` does).
- **P-8 — provider malformed payloads.** With the scripted provider and
  `seed: 1`, feed a fenced non-JSON response and a native call with
  `arguments: '{bad'`; assert `parseError`/failure class and zero state change
  rather than a handler invocation (extends `session-prompt-boundary.test.ts`).

## Test conclusion

The current suite proves the *shape* of the boundary (typed errors, closed
advertised schemas, rollback, hash tamper detection). The proposals target the
three seams where advertised intent and enforced behavior diverge (F-01/F-02/
F-03/F-04). All proposals use fixed seeds and no live model provider.

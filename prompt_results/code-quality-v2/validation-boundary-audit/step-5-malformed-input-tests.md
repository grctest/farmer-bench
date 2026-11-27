# Step 5 — Exercise malformed inputs (fixed-seed test inventory)

Prompt §3.5 asks for fixed-seed tests for missing fields, wrong types, aliases,
oversized batches, and corrupt persisted JSON. This document maps what exists
and lists proposed additions (text only — no test files were changed).

## 5.1 Existing coverage (source-read, not executed)

| Case | Test | What it asserts |
|---|---|---|
| Catalog validator rejects malformed values | `tests/unit/catalog/validate.test.ts:28-70` | `validateCatalogValue` / loader rejection |
| Catalog cross-references | `tests/unit/catalog/cross-references.test.ts`, `livestock-crossrefs.test.ts` | unknown crop/supplier/parcel ids rejected |
| Tool arg shape / wrong type | `tests/unit/tools/boundary.test.ts:160-186` | non-object args and wrong-typed values rejected without becoming harness faults |
| Snake_case alias reaches handler | `tests/unit/tools/boundary.test.ts:232-257` | `work_order_id` reaches handler; exported schema is closed with `anyOf` alias keys |
| Registry-wide malformed payload sweep | `tests/unit/tools/boundary.test.ts:260-287` | for 200+ tools, payloads `{__unexpected__:true}` and wrong-typed ids produce a *registered* code; does **not** assert VALIDATION_ERROR |
| Handler code inventory | `tests/unit/tools/boundary.test.ts:289-315` | every emitted `code:` literal is registered |
| Batch rollback | `tests/unit/runner/invoke-batch-rollback.test.ts:17-59,61-105` | state/transcript/day-log/snapshot/grid restored after failed batch |
| Provider text-call parsing | `tests/unit/providers/provider-paths.test.ts:467-489` | bare, fenced, invalid JSON, null entries, non-object args, whitespace |
| Native adapter parity | `tests/unit/providers/openrouter-ollama-parity.test.ts:32-99` | well-formed native `tool_calls` normalize identically |
| Persisted JSON boundaries | `tests/unit/persistence/persisted-json-boundaries.test.ts:61-132` | invalid JSON, score reconciliation, unsafe integer, empty outcome, non-string tool calls, outcome enum (standalone), happy path identity |
| Persisted state on disk | `tests/unit/persistence/integrity.test.ts:152` | malformed persisted state fails structure validation |
| Parse map (manual) | `tests/unit/zz-todo-v3-contracts.test.ts:407,706` | `parsePersistedState(JSON.parse(JSON.stringify(state)))` happy path |

## 5.2 Gaps to add (proposed, text only)

Each proposed test should use a fixed literal seed (e.g. `seed: 'vba-<case>'`)
and must not contact a live provider.

1. **P-01 — catalog raw-JSON read typing** (F-01). In
   `tests/unit/catalog/validate.test.ts`, corrupt `data/management-zones/zones.json`
   and `data/ecosystem-markets/programs.json` in a temp copy, call
   `loadManagementZoneCatalog()` / `loadEcosystemMarketCatalog()`, and assert a
   `FarmBenchValidationError` with `code === 'VALIDATION_ERROR'` (currently raw
   `SyntaxError`). Also assert a cross-ref failure from
   `loadCatalogBundle` (e.g. unknown crop id) yields the typed code rather than
   `TypeError` (`catalog/loader.ts:400-416`).
2. **P-02 — native provider malformed calls** (F-02). In
   `tests/unit/providers/openrouter-ollama-parity.test.ts`, supply a mock
   response with `tool_calls: [{function:{name:'get_fields'}}, {arguments:'{}'}]`
   and assert an explicit malformed-payload signal and **zero** dispatched
   calls (current adapters drop the unnamed entry and dispatch the good one).
   Add a case where `arguments` is an invalid JSON string and assert
   `responseEvidence.malformed === true` (currently false — `session.ts:837`).
3. **P-03 — generated tool unknown key and wrong type** (F-03). In
   `tests/unit/tools/boundary.test.ts`, pick a generated tool without
   `REQUIRED_TOOL_ARGS` (e.g. `end_phase`), assert `{ __unexpected__: true }`
   and a wrong-typed numeric key are rejected with `VALIDATION_ERROR`, while
   snake_case aliases remain accepted (`work_order_id` case at `:232-238`).
4. **P-04 — persisted score outcome enum** (F-04). In
   `tests/unit/persistence/persisted-json-boundaries.test.ts`, add
   `parsePersistedScore({...validScore, outcome:'bogus'})` and assert
   `PersistedDataError` (currently accepted and returned as `FarmOutcome`).
5. **P-05 — persisted manifest / archive typing** (F-05). In
   `tests/unit/season/manifest-seal.test.ts` and
   `tests/unit/persistence/archive.test.ts`, assert corrupt manifests yield
   `PersistedDataError` instead of `TypeError`/`Error`, and that
   `verifyRunManifest` with invalid JSON returns `false` per its documented
   contract (`run-manifest.ts:75,106-118`).
6. **P-06 — grid snapshot shape** (F-05). Write a grid row whose JSON is valid
   and re-hashed but whose `record` is not an object; assert
   `readLatestGridSnapshots` throws `PersistedDataError` before
   `restoreFieldGrid` (`grid-snapshots.ts:97-100`, `dispatcher.ts:380-382`).
7. **P-07 — transcript code narrowing** (F-06). Insert a transcript row with
   `error_code = 'NOT_A_CODE'` and assert
   `run-store.listTranscriptEntries` rejects with `PersistedDataError`
   (currently returned raw at `run-store.ts:548`).
8. **P-08 — harness-fault rollback** (F-07). Extend
   `invoke-batch-rollback.test.ts` with a batch whose later call forces a
   handler throw; assert `session.harnessErrors.length` is restored to the
   pre-batch value after rollback.
9. **P-09 — score/profit invariant on migration reads** (F-09). Write a
   shape-valid snapshot with duplicate field ids and `state_hash = NULL`, run
   migration backfills, and assert typed rejection from the shared
   shape+invariant helper.
10. **P-10 — batch guards** (already partly covered). Verify by source that
    tests assert `BATCH_TOO_LARGE` for 13 calls (`MAX_TOOL_CALLS_PER_ROUND = 12`,
    `limits.ts:13`) and `PHASE_ADVANCEMENT_NOT_FINAL` for a non-final
    `end_phase` (`dispatcher.ts:1561-1585`). If absent, add fixed-seed cases.

## 5.3 Scope note

These are proposals only. No test file, fixture, or golden file was created or
modified, and no command-based test run was performed (operator instruction).

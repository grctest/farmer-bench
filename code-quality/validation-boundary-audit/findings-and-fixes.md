# Findings and fixes — validation-boundary audit

Severity-ranked findings from a source-verified, read-only audit of FarmBench's
four trust boundaries (catalog loads, tool arguments, provider payloads,
persisted reads). Every section-4 symbol was opened in source and its callers
traced across `src/` and `tests/`; the `invokeBatch` rollback path, generated vs
declared tool schemas, provider parse/dispatch handoff, and persisted read
validation were examined directly. Validation was performed with fixed seeds;
no live model provider was invoked. Exact command output is in
[step-6-validation-results.md](step-6-validation-results.md); per-step detail is
in the other documents of this folder. **All fixes below are proposals only —
do not apply them as part of this analysis task.**

## Summary table

| ID | Severity | Finding | Boundary | Steps |
|---|---|---|---|---|
| F-01 | **High** | Generated-tool dispatch schema is open and type-less while the advertised schema is closed and typed; wrong-typed args are silently defaulted inside handlers | Tool args | 2, 3, 5 |
| F-02 | **Medium-High** | Catalog schema/cross-reference failures in several loaders throw raw `TypeError`/`RangeError`/`SyntaxError` instead of `FarmBenchValidationError` | Catalog | 2, 4, 5 |
| F-03 | **Medium** | Persisted reads validate shape + hash but not state invariants; `parsePersistedState` ends in `as FarmState` | Persisted | 2, 3, 5 |
| F-04 | **Medium** | Raw `TypeError`/`RangeError` from a handler on agent input is classified `HARNESS_ERROR` (harness fault), contradicting the `classifyToolError` doc comment; no test that malformed inputs never produce harness errors | Tool args / errors | 4, 5 |
| F-05 | **Low** | Single-call invocation has no explicit rollback for side seams (grid store, rollup cache, transcript, idempotency); correctness relies on functional state and handler discipline | Tool args | 3 |
| F-06 | Info (works) | Closed provider-facing schemas; strict shared Ajv; stable typed taxonomy; batch guards + full rollback incl. grid/store; hash tamper detection; score reconciliation; provider deferral | all | all |

---

## F-01 — High — generated-tool dispatch schema is open and type-less

- **Evidence:** `tools/registry.ts#validationSchemaFor:216-233` builds the
  dispatch schema as `{ type: 'object', ...(closed ? { additionalProperties: false } : {}), properties: { ...VALIDATION_ARG_KEYS.map((key) => [key, {}]) } }`.
  `additionalProperties:false` is set only when `closed=true`, which happens
  solely for tools listed in `REQUIRED_TOOL_ARGS`
  (`registry.ts:387-408`); every other generated tool gets the open form
  (`:387-394`). Property fragments are bare `{}` (`:227`), so no type is
  enforced. `validateToolArgs` selects this schema preferentially
  (`runner/tool-validation.ts#validateToolArgs:54-70`: `tool.validationInputSchema ?? tool.inputSchema`).
  Meanwhile the *advertised* schema `fallbackInputSchema` is closed
  (`registry.ts:236-249`, `additionalProperties:false` at `:243`) and typed via
  `toolArgSchema` (`tools/input-schema-fallbacks.ts#toolArgSchema:576-591`,
  complex fragments at `:507-573`). Downstream handlers use permissive readers:
  `tools/registry-types.ts#numberArg:291-298` returns `fallback` (default `0`)
  for wrong/missing types and `#stringArg:171-174` returns `''`. The parity test
  `tests/unit/tools/schema-handler-parity.test.ts:28-248` only checks the
  *advertised* schema's key coverage/typing, not dispatch enforcement.
- **Effect:** a malformed provider or operator call that would be rejected by
  the advertised schema passes dispatch for most generated tools; unknown keys
  are accepted outright and wrong types are silently converted to defaults
  inside handlers. This breaks the documented contract in
  `lat.md/error-model.md#Validation boundaries` ("fail as explicit rejections,
  never partial state") and can change deterministic state from an
  out-of-contract input without a `VALIDATION_ERROR`. It also means the
  advertised and enforced surfaces disagree, which is a fairness/comparability
  hazard for provider-driven runs.
- **Fix (proposed):** in `src/farmbench/tools/registry.ts`, make
  `validationSchemaFor` return the same closed, typed per-tool schema used for
  `inputSchema` — i.e. set `additionalProperties: false` unconditionally and
  populate properties with `toolArgSchema(key)` instead of `{}` (or simply
  assign `validationInputSchema: inputSchema` for generated tools at
  `:387-408`). Keep the `REQUIRED_TOOL_ARGS` `allOf` alternatives. Do **not**
  loosen `fallbackInputSchema`. Then add fixed-seed tests P-1/P-2 in
  `tests/unit/tools/boundary.test.ts` (seed `boundary-generated-closed`) asserting
  `VALIDATION_ERROR` for an unknown key and for a wrong-typed numeric key on a
  generated tool, and P-3 (seed `boundary-alias`) asserting snake_case aliases
  still reach handlers. Update `lat.md/tool-domains#Schema fallbacks` to state
  that dispatch enforces the same closed schema it advertises. Evidence to re-run:
  targeted boundary tests, `bun run catalog`, `bun run check`.

## F-02 — Medium-High — catalog errors are not uniformly typed

- **Evidence:** `catalog/validate.ts#validateCatalogValue:28-49` is the intended
  seam — strict Ajv + `FarmBenchValidationError` (`code:VALIDATION_ERROR`), and
  `tests/unit/catalog/validate.test.ts:26-61` proves it for the validator and
  `parseEventsCatalog`. But several loaders bypass it: `catalog/calendar.ts#parseCalendarCatalog:71-81`
  compiles with `sharedAjv.compile` and throws `new TypeError('Invalid calendar catalog: …')`
  at `:80`; `catalog/human-baselines.ts#parseHumanBaselineCatalog:25-37` throws
  `TypeError` at `:36`; `catalog/grain-handling.ts#parseGrainHandlingCatalog:97-109`
  throws `TypeError` at `:108`; `catalog/supply-shocks.ts:24-32` and
  `catalog/negotiation.ts`/`catalog/land-auctions.ts` follow the same pattern.
  Cross-reference/range checks throughout the catalog layer also throw raw
  `TypeError`/`RangeError` (e.g. `calendar.ts:87`, `grain-handling.ts:115-124`,
  `catalog/source-register.ts:1414-1454`, `catalog/provisional.ts:841-906`,
  `catalog/products.ts:222-356`). JSON read failures from `Bun.file(...).json()`
  (e.g. `calendar.ts:64-66`, `human-baselines.ts:20`) surface as raw
  `SyntaxError`.
- **Effect:** catalog corruption — a named trust boundary in
  `lat.md/error-model.md#Validation boundaries` — does not reliably produce a
  typed rejection with the stable `VALIDATION_ERROR` code. Callers cannot catch
  on a stable code; if such a throw occurred inside a tool-handler path it
  would be classified `HARNESS_ERROR` by `classifyToolError` (see F-04),
  misattributing bad data as a harness fault.
- **Fix (proposed):** route every catalog schema failure through
  `validateCatalogValue` (or add a shared `assertCatalogSchema(schema, value, label)`
  helper in `catalog/validate.ts` that throws `FarmBenchValidationError` and
  use it in `calendar.ts:71-81`, `human-baselines.ts:25-37`,
  `grain-handling.ts:97-109`, `supply-shocks.ts:24-32`, `negotiation.ts`,
  `land-auctions.ts`, `products.ts`). Convert cross-reference/range
  `TypeError`/`RangeError` throws in loaders and in
  `source-register.ts`/`provisional.ts` to `FarmBenchValidationError` (or a
  catalog-specific typed subclass carrying `VALIDATION_ERROR`). Wrap
  `Bun.file(...).json()` in a shared `readCatalogJson` helper that rethrows a
  typed boundary error. Add proposed test P-4 in
  `tests/unit/catalog/validate.test.ts` asserting typed errors for the three
  named loaders. Update `lat.md/catalog-loaders.md` and
  `lat.md/catalog-domains#Schema and validation` to state that all loaders
  surface the typed code. Keep schemas closed (no loosening).

## F-03 — Medium — persisted reads do not re-check state invariants

- **Evidence:** `persistence/persisted-json.ts#parsePersistedState:76-132`
  checks load-bearing shape (clock/finance/ledger/land/machinery and several
  arrays plus the `phase` enum) and returns `value as FarmState` at `:131`;
  its own header (`:3-7`) says a full engine schema would duplicate the state
  model. `persistence/snapshot-storage.ts#parseSnapshotRow:242-258` adds hash
  verification (`STATE_HASH_MISMATCH` at `:251-256`). A grep of
  `assertStateInvariants` (`engine/state/invariants.ts:89`) shows callers only
  in `engine/facade.ts:154,210,270`, `engine/effects.ts:113`,
  `engine/tick.ts:95`, `engine/scheduler/index.ts:692`,
  `engine/scenario.ts:536`, and `cli/commands/verify-run.ts:28` — none in the
  persistence read path. `tests/unit/persistence/integrity.test.ts:59-126`
  covers tampered JSON and `{"clock":{}}`, but not shape-valid/invariant-invalid
  state.
- **Effect:** a snapshot whose JSON passes the structural check (and whose
  stored hash matches, e.g. a re-hashed corrupt artifact) is returned as a
  trusted `FarmState` until a later tick or explicit `verify-run`. This
  weakens `lat.md/persistence-formats#Persisted JSON` ("never trusted by shape")
  and `lat.md/provenance-integrity#Snapshot integrity`, and could let a corrupt
  read influence scoring before the next invariant boundary.
- **Fix (proposed):** call `assertStateInvariants(state)` inside
  `parsePersistedState` immediately before the return (or inside
  `parseSnapshotRow` after the hash check), letting its throws be wrapped as
  `PersistedDataError('INVALID_PERSISTED_DATA')` with the invariant message
  preserved. Replace the final `as FarmState` with a full narrowing guard if a
  complete persisted-state schema is introduced; otherwise document the
  two-layer guard (shape here, invariants immediately after). Add proposed
  test P-7 in `tests/unit/persistence/integrity.test.ts` writing a shape-valid
  snapshot with negative `finance.cashCents` and duplicate field ids
  (`state_hash = NULL` to isolate shape/invariant from hash errors) and assert
  a typed rejection on read. Update `lat.md/persistence-formats#Persisted JSON`
  to record that reads run invariants.

## F-04 — Medium — agent-input raw throws are classified as harness faults

- **Evidence:** `tools/tool-codes.ts#classifyToolError:576-590` returns
  `HARNESS_ERROR` (`harness:true`) for every value that is not a
  `HarnessError`, `FarmBenchValidationError`, or `FarmBenchError` — including
  raw `TypeError`/`RangeError` (`:587-589`). Its doc comment at `:573` claims
  "RangeError/TypeError on agent-controlled input: VALIDATION_ERROR", a direct
  contradiction. `tests/unit/tools/boundary.test.ts:57-65` pins the actual
  behavior (raw `RangeError`/`TypeError` → `HARNESS_ERROR`;
  `ToolInputError` → `VALIDATION_ERROR`). The registry-wide throw sweep
  (`boundary.test.ts:183-210`) only asserts that codes are *registered*, not
  that malformed inputs never yield `HARNESS_ERROR`.
- **Effect:** if any handler parses malformed agent input with a raw
  `TypeError`/`RangeError`, the dispatcher records a harness fault and returns
  an `error` status instead of a retriable `rejected` validation envelope.
  Harness faults fail the attempt and are diagnostic evidence, so a client
  mistake would be misattributed — the exact failure mode the error taxonomy in
  `lat.md/error-model.md` is meant to prevent.
- **Fix (proposed):** either (a) add explicit `TypeError`/`RangeError` branches
  in `classifyToolError` returning `VALIDATION_ERROR` (`harness:false`) and
  update `tests/unit/tools/boundary.test.ts:57-65` accordingly; or (b) keep the
  current classification and correct the stale comment at
  `tool-codes.ts:573`, then add proposed test P-5 to the registry-wide sweep
  asserting no tool returns `HARNESS_ERROR` for wrong-typed malformed payloads,
  and convert any offending parser to `ToolInputError`
  (`core/errors.ts#ToolInputError:145-153`, `tools/registry-types.ts#requiredStringArg/#requiredNumberArg:135-159`).
  Option (a) is preferred because it makes the code match the documented
  intent; option (b) is acceptable if raw throws are reserved for genuine
  programming faults. Do not change valid-path behavior.

## F-05 — Low — single-call invocation lacks explicit side-seam rollback

- **Evidence:** `runner/dispatcher.ts` builds new state functionally after a
  successful handler return (`nextState = result.state` at `:1368`,
  `nextRun = { ...session.run, state: nextState }` at `:1388`), so a handler
  throw before return (`:1319-1336`) leaves the main `FarmState` untouched.
  However, only `invokeBatch` snapshots mutable seams
  (`:1508`, `runner/session-snapshot.ts#snapshotSessionMutable:67-98`,
  `#restoreSessionMutable:102-149` covering `gridWorld.store`, `rollupCache`,
  transcript, idempotency, store checkpoint). The single-call `invokeTool`
  catch path has no snapshot/restore.
- **Effect:** validation rejections are safe because they occur before any
  handler (step 3), and main state is immutable. But a handler that mutates a
  context-provided seam (`gridWorld.store`, `rollupCache`) and then throws on a
  single call could leave partial state that batch rollback would have caught.
  This is a latent risk, not a demonstrated defect — no handler was proven to
  mutate then throw.
- **Fix (proposed):** wrap the single `invokeToolInternal` handler call in the
  same `snapshotSessionMutable`/`restoreSessionMutable` pair on exception (or
  factor a small `withTransactionalSeams` helper used by both paths), and add a
  fixed-seed single-call analogue of `invoke-batch-rollback.test.ts:17-59`
  (seed `single-call-throw`) that forces a post-mutation throw and asserts grid
  and transcript are unchanged. Alternatively, document the invariant that
  handlers never mutate side seams before returning and enforce it with a test.

## F-06 — Info (verified working, no fix required)

- Catalog: strict shared Ajv (`allErrors:true, strict:true`,
  `catalog/validate.ts:18`) and closed schemas (`additionalProperties:false`
  across `catalog/schemas.ts`); bundle content hash printed by `bun run catalog`
  (`55ee8970…`).
- Tool args: `hasValidArgShape` (`tool-validation.ts:74-77`), `dry_run` gating
  (`:43-53`), 64 KiB arg cap (`runner/limits.ts:10`, `dispatcher.ts:921-934`),
  declared-schema enforcement (`boundary.test.ts:129-181`), `ToolInputError`
  classification (`tool-codes.ts:581-583`).
- Batches: `BATCH_TOO_LARGE` / `PHASE_ADVANCEMENT_NOT_FINAL` stable, retriable
  rejections (`dispatcher.ts:1483-1507`, codes at `tool-codes.ts:78-79`), full
  rollback including grid clone and store `truncateRunAfter`
  (`session-snapshot.ts:102-149`), verified by `invoke-batch-rollback.test.ts`.
- Provider boundary: structural text-call parsing (`prompt.ts:491-538`),
  native-call normalization (`openrouter.ts:268-298`, `ollama.ts:222-247`), and
  unconditional handoff to `invokeBatch` (`session.ts:818-822`) — no unvalidated
  path to a handler.
- Persisted reads: `decodeJsonArtifact` + `PersistedDataError`
  (`persisted-json.ts:15-72`), phase enum check (`:119-130`), score
  reconciliation (`:154-162`), fail-closed outcome/toolCall narrowing
  (`:173-201`), and hash tamper detection (`snapshot-storage.ts:242-258`,
  `integrity.test.ts:61-95`).
- Error taxonomy: canonical/boundary/handler code sets, `requireToolResultCode`,
  `canonicalToolCode`, `toolStatusForCode`, and a registry-wide code-registration
  test (`tool-codes.ts:23-83,529-554`; `boundary.test.ts:212-230`).

## Recommended fix order

1. **F-01** — unify dispatch and advertised tool schemas; without this the
   boundary silently mis-handles malformed external input. Add P-1/P-2/P-3.
2. **F-02** — normalize all catalog failures to `FarmBenchValidationError`
   (P-4); this makes the catalog boundary's typed contract real.
3. **F-03** — re-run invariants on persisted reads (P-7) so corrupt snapshots
   fail closed at the read seam.
4. **F-04** — resolve the doc/behavior contradiction and add P-5; ensure agent
   mistakes are rejections, not harness faults.
5. **F-05** — explicit single-call seam rollback (or documented invariant) as a
   defensive follow-up; F-06 needs no action.

## Scope guardrails respected

- No source, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, `plans/`,
  `deferred/`, generated file, physics value, calibrated value, or golden
  fixture was changed.
- No schema was loosened and no previously rejected value was accepted to make
  a check pass; proposals F-01/F-02/F-03 only *tighten* or *type* boundaries.
- `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`
  and `agent-*` outputs were not touched.
- No live model provider was invoked; all evidence is from fixed-seed,
  provider-free checks and source inspection.

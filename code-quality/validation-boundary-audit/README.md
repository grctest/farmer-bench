# Validation-boundary audit — FarmBench

**ANALYSIS ONLY — READ-ONLY AUDIT.** This folder documents an audit of the four
FarmBench trust boundaries (catalog loads, tool arguments, provider payloads,
persisted reads). No repository file was edited. Every "fix" below is a
*proposed* file/symbol-level change recorded in
[findings-and-fixes.md](findings-and-fixes.md) for a later, separate
implementation request.

## Scope and method

- Grounded first in the non-test `lat.md` docs, especially
  `lat.md/error-model.md#Validation boundaries`, `lat.md/catalog-loaders.md`,
  `lat.md/catalog-domains.md`, `lat.md/tool-domains.md`,
  `lat.md/persistence-formats.md`, `lat.md/runner-internals.md`, plus
  `lat.md/catalog.md`, `lat.md/provenance-integrity.md`, `lat.md/tools.md`,
  `lat.md/tool-catalog.md`, `lat.md/persistence.md`, `lat.md/providers.md`,
  `lat.md/invariants.md`, `lat.md/state-seams.md`, `lat.md/design-decisions.md`,
  `lat.md/architecture.md`, `lat.md/core-primitives.md`, the root `README.md`
  and `CONTRIBUTING.md`. Per the spec, `plans/`, `deferred/`,
  `lat.md/tests/**` and `lat.md/.cache/**` were not read.
- Verified every section-4 symbol against source and traced callers across
  `src/` and `tests/`. All line numbers cite the files as read during this
  audit (2026-11-23).
- Worked from fixed seeds only (`--seed 1` style; boundary tests use literal
  seeds such as `boundary-shape`, `batch-rollback`, `seed`). **No live model
  provider was invoked.**
- Read-only commands run: `bun run catalog`, a targeted `bun test` selection,
  the full `bun test` (did not finish; see below), `bun run check` (blocked by
  environment), individual static gates (`types`, `arch`, `security`,
  `api:check`), and `lat check` (CLI unavailable). Exact output is in
  [step-6-validation-results.md](step-6-validation-results.md).

## Verdict

**Partial conformance.** The *shape* of the intended boundary design is present
and well tested: closed provider-facing schemas, a shared strict Ajv instance,
typed error classes, batch guards with stable `BATCH_TOO_LARGE` /
`PHASE_ADVANCEMENT_NOT_FINAL` codes, and full batch rollback including grid and
store watermarks. Three seams fall short of the documented contract:

1. **Dispatch-time tool-arg validation is open and type-less for generated
   tools** while the advertised schema is closed and typed, so wrong types are
   silently defaulted inside handlers instead of rejected at the seam
   (F-01, High).
2. **Catalog corruption is not uniformly a typed rejection** — several loaders
   throw raw `TypeError`/`RangeError` on schema failure (F-02, Medium-High).
3. **Persisted reads validate shape and hash but not state invariants**, ending
   in an `as FarmState` cast (F-03, Medium).

Two smaller issues: agent-input `TypeError`/`RangeError` escaping a handler is
classified as a harness fault despite a doc comment claiming otherwise
(F-04, Medium), and single-call invocation has no explicit rollback for side
seams such as the grid store (F-05, Low). The remaining controls verify as
working (F-06, Info).

## Document index

| Step | Document | One-line status |
|---|---|---|
| 1. Entry points | [step-1-entry-points.md](step-1-entry-points.md) | Four boundaries inventoried with file/symbol/line; all external inputs funnel through a small set of seams. |
| 2. Schema enforcement | [step-2-schema-enforcement.md](step-2-schema-enforcement.md) | Catalog schemas are closed and strict; generated tool schemas are closed when advertised but open/untyped when dispatched; persisted reads are structural only. |
| 3. Transactional behavior | [step-3-transactional-behavior.md](step-3-transactional-behavior.md) | Batch rollback covers every mutable seam; validation/shape rejects happen before any mutation; single-call side-seam rollback is implicit. |
| 4. Error codes | [step-4-error-codes.md](step-4-error-codes.md) | Stable codes exist at every boundary, but catalog and raw-throw paths leak generic errors. |
| 5. Malformed inputs | [step-5-malformed-input-tests.md](step-5-malformed-input-tests.md) | Coverage exists per boundary; proposed fixed-seed additions close the alias/wrong-type/corruption gaps. |
| 6. Validation | [step-6-validation-results.md](step-6-validation-results.md) | `catalog`, targeted tests, types/arch/security/API pass; full `check`/`lat check` blocked by environment; one pre-existing unrelated full-suite failure observed. |
| Matrix | [boundary-acceptance-rejection-matrix.md](boundary-acceptance-rejection-matrix.md) | Boundary-by-boundary accept/reject matrix with actual behavior and PASS/GAP status. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-06 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- The four boundaries named in `lat.md/error-model.md#Validation boundaries`
  map to: `src/farmbench/catalog/validate.ts#validateCatalogValue` +
  `catalog/loader.ts#loadCatalogBundle`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`
  + `runner/dispatcher.ts#invokeTool`; provider adapters
  (`providers/openrouter.ts`, `providers/ollama.ts`) +
  `providers/prompt.ts#parseToolCallsFromText` + `invokeBatch`; and
  `src/farmbench/persistence/persisted-json.ts#parsePersistedState`.
- All boundaries share the strict Ajv instance `sharedAjv = new Ajv({ allErrors: true, strict: true })`
  (`catalog/validate.ts:18`) for schema-backed checks. Tool args reuse it via
  `tool-validation.ts:1,60`; catalog loaders via `validateCatalogValue` or
  direct `sharedAjv.compile` (see F-02).
- The proxy for "no partial state" is twofold: engine state is functional
  (`dispatcher.ts:1368-1388` builds a new `FarmState` and a new run object), and
  `invokeBatch` snapshots/restores every mutable seam
  (`session-snapshot.ts#snapshotSessionMutable:67-98`,
  `#restoreSessionMutable:102-149`) including `gridWorld.store` clones and
  store watermarks via `truncateRunAfter`.
- Provider tool calls are **never** trusted as typed: text calls are parsed
  structurally (`prompt.ts#parseToolCallsFromText:491-538`), native-call
  adapters preserve raw arguments (`openrouter.ts#parseArguments:291-298`), and
  every call is re-validated by `invokeTool`/`invokeBatch` before a handler runs.
- No validation fix loosened a schema or accepted a previously rejected value;
  no physics, calibrated values, golden fixtures, or generated files were
  touched.

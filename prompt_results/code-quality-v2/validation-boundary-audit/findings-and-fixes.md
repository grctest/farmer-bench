# Findings and fixes — validation-boundary audit (v2)

Severity-ranked, source-verified findings from a read-only audit of the four
FarmBench trust boundaries. **All proposed fixes are TEXT ONLY.** No source,
test, config, `lat.md/`, README, CONTRIBUTING, generated file, or golden fixture
was changed. Command-based validation was intentionally skipped per operator
instruction; see [step-6-validation-results.md](step-6-validation-results.md).

## Severity summary

| ID | Severity | Finding | Boundary |
|---|---|---|---|
| F-01 | **High** | Catalog JSON reads bypass typed wrapper; schema/cross-ref failures leak raw `TypeError`/`RangeError`/`SyntaxError` | Catalog |
| F-02 | **High** | Native provider tool calls with no usable `name` are silently dropped; malformed JSON args pass through raw; no malformed signal | Provider |
| F-03 | **Medium-High** | Dispatch-time schema for most generated tools is open (unknown keys accepted) and unknown-key fragments fall through to `{}` | Tool args |
| F-04 | **Medium** | `parsePersistedScore` narrows `outcome` only to non-empty string although return type is `FarmOutcome`; closed guard exists but is unused there | Persisted |
| F-05 | **Medium** | Persisted manifest/archive/grid seams use raw `TypeError`, generic `Error`, unchecked casts; `verifyRunManifest` catch no longer matches its decoder | Persisted |
| F-06 | **Medium** | Persisted transcript `error_code` (and phase/round/tick) returned raw without closed-code validation | Persisted |
| F-07 | **Low** | Batch rollback omits `harnessErrors`, leaving fault evidence after a rolled-back batch | Tool args |
| F-08 | **Low** | Single-call invocation has no explicit side-seam rollback (prior F-05 still open) | Tool args |
| F-09 | **Low** | Migration backfills call `parsePersistedState` without `assertStateInvariants` | Persisted |
| F-10 | **Info** | Idempotency writes under raw `callId` never read (lookups use content-addressed key) | Tool args |
| F-11 | **Info** | Verified-working controls (no fix) | All |

---

## F-01 — High — Catalog boundary does not reliably produce typed rejections

**Evidence (current source).**
- The typed seam exists: `src/farmbench/catalog/validate.ts#validateCatalogValue:28-49`
  (strict Ajv at `:18`, throw `FarmBenchValidationError` at `:48`) and
  `#readCatalogJson:52-61` (typed rethrow at `:57-60`).
- But ~20 loaders read JSON with the raw primitive instead of the wrapper:
  `catalog/crops.ts:23`, `calendar.ts` is the exception (`calendar.ts:61-64`),
  `events.ts:11`, `labour.ts:11`, `water.ts:12`, `realism.ts:21`,
  `management-zones.ts:20`, `ecosystem-markets.ts:20`, `animals.ts:12`,
  `apiary.ts:11`, `climate.ts:11`, `community.ts:11`, `competitors.ts:11`,
  `chains.ts:55`, `documents.ts:10`, `finance.ts:11`, `genetics.ts:11`,
  `options.ts:11`, `run-modes.ts:11`, `sensors.ts:11`, `varieties.ts:17`.
- Two loaders compile schemas directly and throw raw `TypeError` on schema
  failure: `management-zones.ts#parseManagementZoneCatalog:25-37` (throw at
  `:36`) and `ecosystem-markets.ts#parseEcosystemMarketCatalog:25-37` (throw at
  `:36`).
- Cross-reference/range checks also throw raw errors: `catalog/loader.ts:400-416`
  (`assertCanonicalCropRegistry`), `:439-463` (`assertProductReferences`),
  `:580-593` (`assertWaterReferences`); `crops.ts:31,77,97`;
  `events.ts:49-77`; `markets.ts:31-77`; `water.ts:49-100`.
- Consequence: `tools/tool-codes.ts#classifyToolError:665-679` maps a raw
  `TypeError`/`RangeError` to `HARNESS_ERROR` (`:678`), so a catalog failure
  reaching a tool path is misclassified as a harness fault.

**Proposed fix (text only).**
1. In every loader listed above, replace the raw read:
   ```ts
   // before (e.g. management-zones.ts:20)
   const catalog: unknown = await Bun.file(join(dir, 'zones.json')).json();
   // after
   const catalog: unknown = await readCatalogJson(join(dir, 'zones.json'));
   ```
   import `readCatalogJson` from `./validate.ts`.
2. In `catalog/validate.ts`, add a shared typed helper and use it where
   `sharedAjv.compile` + hand-rolled details currently exist:
   ```ts
   // new helper (proposed)
   export function assertCatalogSchema<T>(
     validate: ValidateFunction<T>, value: unknown, label: string,
   ): T { /* same details formatting as validateCatalogValue:41-47, then
             throw new FarmBenchValidationError(`Invalid ${label}: ${details}`) */ }
   ```
   Apply at `management-zones.ts:28-36` and `ecosystem-markets.ts:28-36`.
3. In `loader.ts` and the per-domain loaders, convert each `throw new TypeError(`
   / `throw new RangeError(` used for catalog *data* problems to
   `throw new FarmBenchValidationError(` (keep `TypeError` only for genuine
   programming faults). Do not loosen any schema.
4. Proposed test P-01 (`tests/unit/catalog/validate.test.ts`, fixed seed), see
   step-5. Documentation proposal: state in `lat.md/catalog-loaders.md` that
   every loader surfaces `VALIDATION_ERROR`.

---

## F-02 — High — Malformed native provider tool calls are silently dropped

**Evidence.**
- `src/farmbench/providers/openrouter.ts#normalizeToolCalls:267-288`: `name` is
  resolved from `call.name` or `fn.name`; at `:282` `if (name === null) continue;`
  drops the entry with no error.
- `src/farmbench/providers/ollama.ts#normalizeToolCalls:221-241`: identical drop
  at `:236`.
- `parseArguments` (`openrouter.ts:290-298`, `ollama.ts:243-251`) returns the raw
  string on JSON parse failure (`:296` / `:249`), so `args` can be a non-object.
- `src/farmbench/providers/session.ts:678-684` assigns `response.toolCalls`
  unverified; `:799-817` builds `rawCalls`; `:834-840` records
  `responseEvidence` where `malformed` is derived only from
  `parsed.parseError` (`:837`). Native malformed payloads therefore never set
  the malformed flag.
- `invokeBatch` is called with the surviving calls (`:841-845`); a mixed batch
  (one malformed + one valid call) executes only the valid one. There is no
  explicit rejection of the provider payload at the boundary.
- Text-channel counterpart is correct (`providers/prompt.ts:682-729`), which
  makes the divergence concrete.

**Proposed fix (text only).**
1. Introduce a typed provider-payload rejection in `providers/types.ts` (or
   reuse `FarmBenchValidationError` from `core/errors.ts`) carrying a bounded
   `issues` array, e.g. `ProviderPayloadError` with `code: 'VALIDATION_ERROR'`.
2. Change `normalizeToolCalls` in both adapters to return a structured result:
   ```ts
   // before
   if (name === null) continue;
   // after (proposed)
   if (name === null) { issues.push({ path: `/tool_calls/${i}`, message: 'missing tool name' }); continue; }
   ```
   and do the same when `parseArguments` fails. Return `{ calls, issues }`.
3. In `session.ts#runProviderDay` (`:325`; native assignment at `:684`,
   call handling at `:799-840`), when `issues.length > 0`:
   set `responseEvidence.malformed = true` and do **not** dispatch any call from
   that response (fail closed), emitting an explicit `errorCode` evidence entry
   and a retriable `VALIDATION_ERROR` classification. Keep well-formed native
   behavior unchanged.
4. Proposed test P-02 (`tests/unit/providers/openrouter-ollama-parity.test.ts`),
   see step-5. Documentation proposal: extend `lat.md/error-model.md#Validation
   boundaries` with the native-payload rejection rule.

---

## F-03 — Medium-High — Generated-tool dispatch schema remains open

**Evidence.**
- `src/farmbench/tools/registry.ts#validationSchemaFor:217-237`:
  `...(closed ? { additionalProperties: false } : {})` at `:227`.
  `TOOL_REGISTRY:403-410` calls `validationSchemaFor(wrapped.domain)` with the
  default `closed = false` for every generated tool without
  `REQUIRED_TOOL_ARGS`; only `:411-424` uses `closed = true`.
- `runner/tool-validation.ts#validateToolArgs:54` prefers
  `tool.validationInputSchema ?? tool.inputSchema`, so the open schema wins
  over the closed advertised schema (`registry.ts#fallbackInputSchema:239-253`,
  `additionalProperties:false` at `:247`).
- `tools/input-schema-fallbacks.ts#toolArgSchema:803-819` types known keys but
  falls through to `{}` at `:818` (e.g. `interrupt`, `reflect` are in none of the
  typed sets found at `:538-599` and `:570-619`).
- Permissive readers silently default wrong types:
  `tools/registry-types.ts#numberArg:318-325` (fallback `0`), `#stringArg:171-174`
  (`''`). `tests/unit/tools/boundary.test.ts:266-286` only asserts that emitted
  codes are *registered*, not that malformed input yields `VALIDATION_ERROR`.
- Prior audit F-01 is therefore only partially fixed: property fragments are
  now typed (`registry.ts:230` uses `toolArgSchema(key)`), but the schema is
  still open.

**Proposed fix (text only).**
1. In `registry.ts#validationSchemaFor`, make the dispatch schema match the
   advertised one:
   ```ts
   // before
   type: 'object',
   ...(closed ? { additionalProperties: false } : {}),
   // after (proposed)
   type: 'object',
   additionalProperties: false,
   ```
   `closed` can be removed as a parameter; keep the `REQUIRED_TOOL_ARGS`
   `allOf` alternatives from `:411-424`.
2. Ensure `VALIDATION_ARG_KEYS` (`:312-321`) covers every alias used by
   `normalizeToolArgKeys` (`registry-types.ts:206-267`) so documented aliases
   keep working; add any missing legacy keys rather than loosening the schema.
3. In `input-schema-fallbacks.ts#toolArgSchema`, replace the bare `{}`
   fallthrough with a conservative closed scalar fragment (e.g.
   `{ type: ['string','number','boolean','null'] }` only for keys that genuinely
   accept varied types), leaving complex structured keys on their explicit
   typed fragments at `:600-800`.
4. Proposed tests P-03 (`tests/unit/tools/boundary.test.ts`) covering unknown
   key, wrong type, and alias preservation. Documentation proposal: correct
   `lat.md/tool-domains.md#Schema fallbacks:35` to say dispatch enforces a
   closed schema and only enumerated aliases are tolerated.

---

## F-04 — Medium — Persisted score outcome is not narrowed to the enum

**Evidence.**
- `src/farmbench/persistence/persisted-json.ts#parsePersistedScore:141-176`
  checks `typeof score['outcome'] === 'string' && length > 0` at `:169-174`,
  then `return value as FarmScoreBreakdown` at `:175`.
- `FarmScoreBreakdown.outcome` is typed `FarmOutcome`
  (`src/farmbench/engine/scoring.ts:713-725`, field at `:718`).
- A closed guard already exists but is not used here:
  `persisted-json.ts#parsePersistedOutcome:193-207` accepts only
  `completed | bankrupt | agent_failure | provider_failure | interrupted`.
- `run-store.ts#readRunScore:463-477` returns that value directly; callers
  (results/manifests) treat it as the enum.
- `tests/unit/persistence/persisted-json-boundaries.test.ts:90-95` tests only
  the empty-string case; `:113-131` tests `parsePersistedOutcome` separately,
  leaving the integration gap untested.

**Proposed fix (text only).**
```ts
// before (persisted-json.ts:169-175)
if (typeof score['outcome'] !== 'string' || score['outcome'].length === 0) {
  throw new PersistedDataError('INVALID_PERSISTED_DATA', 'score.outcome must be a non-empty string');
}
return value as FarmScoreBreakdown;
// after (proposed)
const outcome = parsePersistedOutcome(
  typeof score['outcome'] === 'string' ? score['outcome'] : '',
);
return { ...(value as FarmScoreBreakdown), outcome };
```
`parsePersistedOutcome('')` already throws `PersistedDataError` with a
descriptive message (`:203-206`), so both invalid types and unknown strings fail
closed. Proposed test P-04 in `persisted-json-boundaries.test.ts`. Documentation
proposal: note in `lat.md/persistence-formats.md#Persisted JSON:23` that score
reads narrow the outcome enum.

---

## F-05 — Medium — Persisted-read seams use inconsistent error typing and unchecked casts

**Evidence.**
- `src/farmbench/season/manifests.ts#readSeasonManifest:235-335`: invalid
  bundle or duplicate run / hash mismatch throws raw `TypeError` at
  `:250,255,262`.
- `src/farmbench/persistence/archive.ts#verifyRunBundle:303-326` and
  `#importRunBundle:328-376`: invalid manifest throws generic `Error` at
  `:312,319,346` (even though `decodeJsonArtifact` already throws
  `PersistedDataError` at `:314-317`).
- `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:96-108`:
  `decodeJsonArtifact(...) as GridDeltaSnapshotRecord` at `:97-100` — hash is
  checked (`:101-106`) but shape is not; the record is later fed to
  `restoreFieldGrid` via `dispatcher.ts#createSession:380-382`.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest:75-119`: doc says
  "Returns false on tampering" and the catch checks only `SyntaxError`/ENOENT
  (`:106-118`), but `decodeJsonArtifact` (`persisted-json.ts:69-77`) now throws
  `PersistedDataError`, so invalid JSON propagates instead of returning `false`.

**Proposed fix (text only).**
1. Add a shared helper in `persisted-json.ts`, e.g.
   `assertPersistedShape(value, isGuard, label)` that throws
   `PersistedDataError('INVALID_PERSISTED_DATA', ...)`. Use it in
   `season/manifests.ts:249-265` and `archive.ts:318-320,345-347`, replacing
   `throw new TypeError(` / `throw new Error(` for data corruption.
2. In `grid-snapshots.ts:97-100`, replace the unchecked cast with a structural
   guard (validate `record` is an object with the expected delta fields) before
   hashing and returning; throw `PersistedDataError` on failure.
3. In `run-manifest.ts:106-118`, extend the catch predicate to include
   `error instanceof PersistedDataError` (import from `./persisted-json.ts`) so
   invalid JSON returns `false` as documented; keep permission/I/O errors
   rethrown. This restores the boolean contract without accepting corrupt data.
4. Proposed tests P-05/P-06 (step-5). Documentation proposal: `lat.md/
   persistence-formats.md#Persisted JSON` and `#Archives and bundles` should
   state that all read validation failures use `PersistedDataError`.

---

## F-06 — Medium — Transcript read leaves `error_code` unvalidated

**Evidence.**
- `src/farmbench/persistence/run-store.ts#listTranscriptEntries:523-549`:
  `toolCalls` is narrowed via
  `parsePersistedToolCalls(decodeJsonArtifact(...))` (`:545-547`), but
  `errorCode: row.error_code` at `:548` is returned exactly as stored. The SQL
  row type at `:527-534` declares `error_code: string | null` from the database
  with no runtime check.
- Stable codes exist (`tools/tool-codes.ts#isKnownToolCode:629-637`,
  `ERROR_CODES` at `core/errors.ts:18-58`), and `phase`/`round`/`tick` from the
  same row are likewise unchecked (`:541-544`).

**Proposed fix (text only).**
```ts
// before (run-store.ts:548)
errorCode: row.error_code,
// after (proposed)
errorCode: validateTranscriptErrorCode(row.error_code),
```
Add a local helper in `run-store.ts` that returns `null` for `null`, returns the
string when `isKnownToolCode(code)` (`tool-codes.ts:629`) or it is a documented
evidence code (e.g. `PROMPT_MISMATCH`, `NO_ACTION_RESPONSE` from
`session.ts:818,826`), else throws
`PersistedDataError('INVALID_PERSISTED_DATA', ...)`. Validate `phase` against
`PHASES` and `round`/`tick` as non-negative safe integers in the same helper.
Proposed test P-07 (step-5).

---

## F-07 — Low — `harnessErrors` is not part of batch rollback

**Evidence.**
- `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot:11-35`
  enumerates many seams but omits `session.harnessErrors` (the field is declared
  on `ToolSession` at `dispatcher.ts:277`).
- `restoreSessionMutable:102-160` therefore cannot restore it.
- Handler catch at `dispatcher.ts#invokeToolCore:1390-1407` calls
  `pushHarnessError` (`:1393` → `pushHarnessError:871-878` →
  `appendHarnessFault`, bounded at `core/errors.ts:196-203`) *before* returning
  a rejection envelope; `invokeBatch` then calls `restoreSessionMutable` at
  `:1606`.

**Proposed fix (text only).**
Add `readonly harnessErrorsLength: number` to `SessionMutableSnapshot`
(`session-snapshot.ts:11-35`), set it in `snapshotSessionMutable` (`:67-99`),
and in `restoreSessionMutable` do
`session.harnessErrors.length = snapshot.harnessErrorsLength;` alongside the
transcript truncation at `:136-140`. Alternatively, defer `pushHarnessError`
until after a successful batch commit. Proposed test P-08.

---

## F-08 — Low — Single-call invocation lacks explicit side-seam rollback

**Evidence.**
- `src/farmbench/runner/dispatcher.ts#invokeToolInternal:823-869` has no
  snapshot; the handler call at `:1384-1389` is wrapped only by a catch that
  builds a rejection envelope (`:1390-1407`).
- `snapshotSessionMutable` / `restoreSessionMutable` are used only by
  `invokeBatch` (`:1586,1606`).
- Main `FarmState` is functionally updated (`:1439,1459,1511`), so no handler
  throw was proven to mutate engine state; `session-snapshot.ts` also clones
  the grid store for batch rollback (`:55-63`). However, `session.baitSeen` is
  mutated *before* the handler call at `dispatcher.ts:1356-1361`, so a single
  call whose handler throws leaves that seam set (batch rollback restores it
  via `session-snapshot.ts:13,107`). This is a concrete latent gap. The prior
  audit's F-05 remains open in current source.

**Proposed fix (text only).**
Wrap the handler invocation in a small shared helper used by both paths:
```ts
// proposed helper (runner/session-snapshot.ts)
export function withSeamRollback<T>(session: ToolSession, fn: () => T): T {
  const snapshot = snapshotSessionMutable(session);
  try { return fn(); }
  catch (error) { restoreSessionMutable(session, snapshot); throw error; }
}
```
Call it around `tool.invoke(...)` at `dispatcher.ts:1385-1389` for the
single-call path; leave the batch path's explicit rollback in place (the helper
must not double-restore). Add a fixed-seed analogue of
`invoke-batch-rollback.test.ts:17-59` forcing a post-mutation throw on a single
call. If handlers are proven never to mutate context seams before returning,
document that invariant in `lat.md/runner-internals.md#Session snapshots and
perturbation` instead.

---

## F-09 — Low — Migration backfills skip invariant checks

**Evidence.**
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:328-350` runs
  `parsePersistedState` (`:332-334`), hash check (`:335-342`) **and**
  `assertStateInvariants` (`:343-348`) with typed wrapping (`:346-347`).
- `src/farmbench/persistence/run-store.ts` migration helpers call only
  `parsePersistedState(decodeJsonArtifact(...))`:
  `backfillOpeningStates:916-922`, `backfillStateHashes:945-948`,
  `backfillNormalizedRecords:967-972`. A shape-valid/invariant-invalid state can
  be re-hashed (`:921`) and re-normalized (`:970-971`) before any replay read.

**Proposed fix (text only).**
Add `readValidatedPersistedState(db, runId, stateJson, label)` in
`snapshot-storage.ts` that performs decode + `parsePersistedState` +
`assertStateInvariants` with `PersistedDataError` wrapping, and use it at
`run-store.ts:916-922,945-948,967-972`. Proposed test P-09.

---

## F-10 — Info — Dead idempotency cache keys

**Evidence.**
- `src/farmbench/runner/dispatcher.ts#idempotencyKey:774-793` returns
  `${callId}:${digest}` (`:790-792`) or `native:${roundsUsed}:${digest}`.
- `invokeToolInternal:838-842` looks up that composite key.
- Many rejection/early-return paths instead write the raw `callId` as key:
  `:901,918,932,952,962,977,995,1010,1033,1069,1090,1102,1133,1150,1166,
  1177,1191,1221,1247,1297,1321,1352,1405,1419,1526`.

**Proposed fix (text only).**
Replace `session.idempotency.set(callId, result)` with
`session.idempotency.set(cacheKey, result)` at each cited line (the composite
`cacheKey` is already in scope from `:838`). This makes early rejections
retriable-consistent; do not change the content of the envelopes.

---

## F-11 — Info — Controls verified working (no fix)

Source-verified and preserved:
- Strict shared Ajv with closed catalog schemas: `catalog/validate.ts:18`,
  `catalog/schemas.ts` (`additionalProperties:false` throughout).
- Typed boundary errors: `core/errors.ts:18-216`, `persisted-json.ts:15-207`,
  `providers/types.ts:56-79,132-216`.
- Stable batch codes and rollback: `dispatcher.ts:1557-1648`,
  `tool-codes.ts:73-89`, `session-snapshot.ts:67-160`, verified by
  `tests/unit/runner/invoke-batch-rollback.test.ts:17-105`.
- Pre-mutation validation gates and functional state updates:
  `dispatcher.ts:905-1179,1439-1511`.
- Snapshot read hash + invariant recheck: `snapshot-storage.ts:328-350`,
  `engine/state/invariants.ts:89-149` (this closes the prior audit's F-03).
- Score reconciliation and fail-closed outcome/tool-call parsers:
  `persisted-json.ts:141-207`.
- Provider text-call parser: `providers/prompt.ts:682-729`, tested at
  `provider-paths.test.ts:467-489`.
- `classifyToolError` doc now matches behavior for raw `TypeError`/`RangeError`
  (`tool-codes.ts:651-679`), closing the prior audit's F-04 contradiction.

---

## Out-of-scope blockers / constraints (not code findings)

1. **Command-based validation prohibited by operator.** No `bun`, tests,
   catalog validation, benchmarks, `bun run check`, or command-based `lat`
   validation were run; runtime status of gates is unknown, not passing. All
   findings are static and should be re-confirmed at implementation time.
2. **Live provider calls unauthorized.** Provider-adapter behavior was verified
   by reading source only; no model was contacted.
3. **Prior audit outputs not evidence.** `code-quality/validation-boundary-audit/`
   was used only as a cross-check; its command output was not reused for current
   claims.
4. **Prompt reading restrictions honored.** `plans/`, `deferred/`,
   `lat.md/tests/**` and `lat.md/.cache/**` were not read; acceptance criteria
   that exist only there could not be cross-checked.
5. **No code changes.** Every "fix" above is a textual proposal; implementation
   requires a separate, explicit operator request.

## Recommended implementation order

1. F-01 (typed catalog boundary) — largest untyped surface, low risk to tighten.
2. F-02 (native provider calls) — prevents partially executed malformed batches.
3. F-03 (closed dispatch schema) — aligns enforced and advertised tool contract.
4. F-04/F-05/F-06 (persisted read consistency) — closes enum/type gaps.
5. F-07/F-08/F-09 (rollback seams) — defensive completeness; F-10 optional cleanup.

# Findings and proposed fixes — untested logic coverage

**ANALYSIS ONLY — READ-ONLY AUDIT.** No source, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, plan, or generated file was changed. Every "Fix" below is a severity-ranked **proposal** with exact file/symbol detail for a later, separately authorized implementation request. Evidence comes from the focused `bun test --coverage` runs, lcov line data, zero-reference greps over `tests/**`, and direct source reads; see [step 1](step-1-locate-gaps.md) and [step 6](step-6-validation.md).

Severity reflects risk of a silent regression, not percentage points: typed boundary contracts and typed-error classification rank above defensive branches that valid inputs cannot reach.

## Summary table

| ID | Severity | Finding | Proposed target |
|---|---|---|---|
| F-01 | **High** | Typed `HarnessError` classification branch is never executed; `HarnessError` constructor is never constructed in tests | `tests/unit/tools/boundary.test.ts`, `tests/unit/core/errors.test.ts` |
| F-02 | **High** | Persisted score / tool-call / outcome parsers have zero rejection tests; typed `INVALID_PERSISTED_DATA` codes unasserted | new `tests/unit/persistence/persisted-json-boundaries.test.ts` |
| F-03 | **High** | Provider taxonomy asserts only 4 of ~13 outcomes; status and text fallback branches untested | `tests/unit/providers/provider-paths.test.ts` |
| F-04 | **High** | `readRetryAfterMs` reads wall-clock `Date.now()`, making the HTTP-date branch untestable with a fixed expectation | `src/farmbench/providers/types.ts` (proposed seam) + provider test |
| F-05 | **Medium-High** | RNG coordinate-validation branches, `choice` hole detection, and `gamma` scale=0 have no assertions | `tests/unit/core/rng.test.ts`, `rng-distributions.test.ts` |
| F-06 | **Medium** | Fallback-warning scope semantics (no-op outside scope, nested isolation, async propagation) are untested | new `tests/unit/core/fallback-warnings.test.ts` |
| F-07 | **Medium** | Bounded RNG prefix-cache eviction has no regression test despite being a documented resource contract | `tests/property/core/rng-calibration.test.ts` |
| F-08 | **Medium** | Result-code predicate identity/membership and `queued`/`partial` status mapping are unasserted | `tests/unit/tools/boundary.test.ts`, `insurance-readiness-fixes.test.ts` |
| F-09 | **Medium** | Legacy `quantity` argument mirroring and `ToolInputError`-throwing arg readers are untested | `tests/unit/tools/tool-arg-keys.test.ts` |
| F-10 | **Low** | Defensive RNG branches (frame >4 GiB, Poisson/beta/gamma non-convergence) are unreachable at valid inputs; accepted gaps | none proposed |
| F-11 | **Info (blocker)** | Baseline `lat check` has 14 errors (6 dangling test `@lat:` backlinks) and full `bun test` times out with 2 unrelated failures | no change (caveat) |

---

## F-01 — High — typed `HarnessError` classification is a dead test branch

- **Evidence:** `classifyToolError` branches on `error instanceof HarnessError` at `src/farmbench/tools/tool-codes.ts:578-580`; lcov over `tests/unit/tools/boundary.test.ts` + `insurance-readiness-fixes.test.ts` reports `DA:579,0` while all 7 functions are hit. `HarnessError`'s constructor at `src/farmbench/core/errors.ts:202-206` is uncovered even with `errors.test.ts` added (91.80% lines, uncovered `202-206`). The only production throw is `src/farmbench/season/attempt.ts:480`; no test constructs `HarnessError` (the only test-text match is the unrelated helper name `assertReplacementOnlyForHarnessError`). `lat.md/error-model.md#Harness faults` says harness faults are typed records that must fail the attempt, and `lat.md/error-model.md#Tool result codes` says `classifyToolError` maps thrown errors with a harness flag.
- **Effect:** Removing or reordering the `HarnessError` branch would still return `HARNESS_ERROR` from the generic fallback at `tool-codes.ts:589`, so no existing test would catch a harness fault being mislabeled as a domain rejection, or the `name`/`cause` contract being lost. The typed-vs-untyped distinction that protects scoring is invisible to the suite.
- **PROPOSED Fix — tests:**
  - Target: `tests/unit/tools/boundary.test.ts`, extend the existing `exception classification` describe (its `// @lat: [[unit-tools#Tool unit tests#exception classification]]` backlink at line 44 is reused). Add one test:
    ```ts
    test('an explicit HarnessError keeps its name, cause, and harness classification', () => {
      const cause = new Error('loop did not advance');
      const error = new HarnessError('provider loop failed to advance the simulated horizon', { cause });
      expect(error.name).toBe('HarnessError');
      expect(error.code).toBe('HARNESS_ERROR');
      expect(error.cause).toBe(cause);
      expect(classifyToolError(error)).toEqual({
        code: 'HARNESS_ERROR',
        message: 'provider loop failed to advance the simulated horizon',
        harness: true,
      });
    });
    ```
  - No seed needed (pure classifier). If a session fixture is added, use `createRun({ seed: 'harness-boundary-1' })`.
  - Error codes asserted: `HARNESS_ERROR` from `HarnessError.code`; `harness: true`.
  - Backlink: reuse `[[unit-tools#Tool unit tests#exception classification]]`; update that spec's "Covers … with 4 tests" to "with 5 tests" in `lat.md/tests/unit-tools.md:19`.
  - Import `HarnessError` from `src/farmbench/core/errors.ts` (currently not imported there).
- **PROPOSED type contracts:** `expectTypeOf(HarnessError).not.toBeAny();` and `expectTypeOf(classifyToolError(new HarnessError('x')).code).toEqualTypeOf<ToolResultCode>();` in the existing `Compile-time type contracts` block (`boundary.test.ts:277-296`).
- **PROPOSED spec change (if a separate describe is preferred instead):** add leaf `## typed harness faults` under `lat.md/tests/unit-tools.md` with leading paragraph "Verifies that an explicitly typed harness fault keeps its name, cause, and `HARNESS_ERROR` classification at the tool boundary." plus a `Covers [[tests/unit/tools/boundary.test.ts]] with 1 test.` line, and place `// @lat: [[unit-tools#Tool unit tests#typed harness faults]]` directly above that new describe.

## F-02 — High — persisted boundary parsers have no rejection tests

- **Evidence:** `decodeJsonArtifact`, `parsePersistedScore`, `parsePersistedToolCalls`, and `parsePersistedOutcome` have **0 references in tests/**; only `parsePersistedState` is used, and only on a happy-path canonical round-trip (`tests/unit/zz-todo-v3-contracts.test.ts:405-414`, `698-711`). Coverage of `src/farmbench/persistence/persisted-json.ts` with `integrity.test.ts` + `zz-todo-v3-contracts.test.ts` is 64.15% lines with `135-168,173-182,187-199` uncovered — exactly the rejection logic. `lat.md/error-model.md#Validation boundaries` states boundary failures become explicit rejections, never partial state; `PersistedDataError` carries `INVALID_PERSISTED_DATA | STATE_HASH_MISMATCH` (`persisted-json.ts:15-26`).
- **Effect:** A regression that drops the reconciliation check (`:154-162`), accepts unsafe integers (`:142-153`), or passes an unknown outcome through (`:187-200`) would let malformed persisted evidence into scoring/manifests with no narrow test failure — it would surface only in result loading or a golden run.
- **PROPOSED Fix — tests:**
  - Target: new `tests/unit/persistence/persisted-json-boundaries.test.ts`, single describe with `// @lat: [[unit-persistence#Persistence unit tests#persisted JSON boundary rejections]]`.
  - Setup: pure inputs; if a state fixture is needed use `createRun({ seed: 'persisted-boundary-1' })`. Build a valid score fixture: `{ opening: { total: 100 }, terminal: { total: 150 }, profitCents: 50, outcome: 'completed' }`.
  - Exact assertions (each wrapped in `expect(...).toThrow(PersistedDataError)` with a message check):
    - `decodeJsonArtifact('{', 'state')` → code `INVALID_PERSISTED_DATA`, message `state contains invalid JSON` (`persisted-json.ts:63-71`).
    - `parsePersistedScore({ ...valid, profitCents: 49 })` → `score.profitCents does not reconcile opening and terminal NAV` (`:154-162`).
    - `parsePersistedScore({ ...valid, profitCents: Number.MAX_SAFE_INTEGER + 2 })` → `score.profitCents must be a safe integer` (`:142-153`).
    - `parsePersistedScore({ ...valid, outcome: '' })` → `score.outcome must be a non-empty string` (`:163-168`).
    - `parsePersistedScore(valid)` returns the same object reference (happy path, guards the narrowing contract).
    - `parsePersistedToolCalls([1])` → `toolCalls must contain only strings` (`:173-182`); `parsePersistedToolCalls(['get_fields'])` returns the array.
    - `parsePersistedOutcome('bogus')` → `unknown run outcome: bogus` (`:187-200`); loop the five accepted values `completed|bankrupt|agent_failure|provider_failure|interrupted` and assert identity return.
  - Error codes asserted: `INVALID_PERSISTED_DATA` for every rejection; no `STATE_HASH_MISMATCH` (that belongs to the separate hash check).
  - Backlink/spec: add leaf `## persisted JSON boundary rejections` to `lat.md/tests/unit-persistence.md` with leading paragraph "Verifies that malformed persisted score, tool-call, and outcome artifacts fail with typed `INVALID_PERSISTED_DATA` errors instead of leaking partial state." plus `Covers [[tests/unit/persistence/persisted-json-boundaries.test.ts]] with 1 test.` The `// @lat:` comment goes on the new describe, satisfying `require-code-mention: true`.
- **PROPOSED type contracts:** `expectTypeOf(parsePersistedScore).returns.toEqualTypeOf<FarmScoreBreakdown>();`, `expectTypeOf(parsePersistedToolCalls).returns.toEqualTypeOf<readonly string[]>();`, `expectTypeOf(parsePersistedOutcome).returns.toEqualTypeOf<FarmOutcome>();`, `expectTypeOf(PersistedDataError).not.toBeAny();`.

## F-03 — High — provider error taxonomy is only partially pinned

- **Evidence:** `tests/unit/providers/provider-paths.test.ts:69-78` asserts only `{status:404}→MODEL_NOT_FOUND`, `{status:429}→retryable`, `new Error('context too long')→CONTEXT_OVERFLOW`, and `'odd failure'→UNKNOWN`. Source has ~13 distinct outcomes at `src/farmbench/providers/types.ts:139-210`: 401/403→AUTH, 404→MODEL_NOT_FOUND, 429→RATE_LIMIT, 408/504→TIMEOUT, 400+context→CONTEXT_OVERFLOW, plus six text-based fallbacks (AUTH, MODEL_NOT_FOUND, RATE_LIMIT, TIMEOUT, CONTEXT_OVERFLOW, UNKNOWN). `lat.md/error-model.md#Provider failures` documents the stable code + retry hint contract; `lat.md/providers.md#Retries, telemetry, and evidence` makes retryability load-bearing.
- **Effect:** A typo changing 504 from `TIMEOUT` to `UNKNOWN`, or dropping `retryable: true` on rate limits, changes retry behavior silently; no narrow test fails.
- **PROPOSED Fix — tests:**
  - Target: `tests/unit/providers/provider-paths.test.ts`, new describe `provider error taxonomy branches` with `// @lat: [[unit-providers#Provider unit tests#provider error taxonomy branches]]`.
  - Pure inputs, no adapter, no network, no seed. Table-driven cases (assert `code` and `retryable`):
    - `{ status: 401 }` → `AUTH`, `false`; `{ status: 403 }` → `AUTH`, `false` (`types.ts:139-141`).
    - `{ status: 408 }` and `{ status: 504 }` → `TIMEOUT`, `true` (`:160-162`).
    - `{ status: 400, message: 'maximum context length exceeded' }` → `CONTEXT_OVERFLOW`, `false` (`:163-174`).
    - `new Error('unauthorized: api key rejected')` → `AUTH`, `false` (`:177-179`).
    - `new Error('no such model')` → `MODEL_NOT_FOUND`, `false` (`:180-188`).
    - `new Error('quota exceeded')` → `RATE_LIMIT`, `true` (`:189-197`).
    - `new Error('ETIMEDOUT')` → `TIMEOUT`, `true` (`:198-200`).
    - `new Error('token limit exceeded')` → `CONTEXT_OVERFLOW`, `false` (`:201-209`).
    - Retry-after shapes: `{ status: 429, retryAfter: 2 }` → `retryAfterMs === 2000`; `{ status: 429, retryAfter: 2500 }` → `2500`; `{ status: 429, retry_after: '3' }` → `3000`; `{ status: 429, headers: { 'retry-after': '4' } }` → `4000`; `{ status: 429, retryAfter: -5 }` → `0` (clamped by `ProviderError` at `:75-77`).
  - Also assert redaction of the untested token shapes at `types.ts:99-100`: `sk-ant-abcdefgh12345678` and `ghp_abcdefgh12345678` are replaced by `[REDACTED]`; the existing test at `provider-paths.test.ts:64-68` only covers `sk-or-*` and `Bearer`.
  - Backlink/spec: add leaf `## provider error taxonomy branches` to `lat.md/tests/unit-providers.md` with leading paragraph "Verifies that numeric status, message fallback, and Retry-After shapes map to stable provider codes with the documented retryability." plus `Covers [[tests/unit/providers/provider-paths.test.ts]] with 2 tests.` (one table test, one retry-after test).
- **PROPOSED type contracts:** `expectTypeOf(classifyProviderError).returns.toEqualTypeOf<ProviderError>();`, `expectTypeOf(ProviderError).not.toBeAny();`, `expectTypeOf(redactProviderText).parameter(1).toEqualTypeOf<readonly string[]>();`.

## F-04 — High — wall-clock read blocks deterministic retry-after assertion

- **Evidence:** `readRetryAfterMs` at `src/farmbench/providers/types.ts:124-125` computes `Math.max(0, date - Date.now())` for an HTTP-date `Retry-After`. No test exercises that branch (only four classification outcomes are asserted, as in F-03). `code-quality-prompts/08-untested-logic-coverage.md` §3.5 forbids wall-clock time; `lat.md/design-decisions.md#Determinism first` excludes wall-clock from state/hashing; `lat.md/tests/unit.md#no wall-clock in engine paths` already has a source-scan guard.
- **Effect:** The branch cannot be asserted with an exact value, so a regression in date parsing or clamping would be discovered only against a live provider — which this audit may not invoke.
- **PROPOSED Fix — source seam (not applied):** add an optional injected clock to the pure helpers:
  ```ts
  function readRetryAfterMs(error: unknown, nowMs: number = Date.now()): number | undefined
  export function classifyProviderError(provider: string, error: unknown, nowMs: number = Date.now()): ProviderError
  ```
  and pass `nowMs` through at `types.ts:136`. Keep the default so all existing callers are unchanged; `nowMs` is not part of state or hashing.
- **PROPOSED Fix — test:** in the F-03 describe, pass a fixed `nowMs = Date.parse('2026-01-01T00:00:00.000Z')` with `{ status: 429, retryAfter: '2026-01-01T00:00:02.000Z' }` and assert `retryAfterMs === 2000`. Assert numeric seconds (`'2'` → 2000) and the 1000-unit heuristic boundary (`1000` → 1_000_000 ms, `1001` → 1001 ms) so the ms-vs-seconds decision at `types.ts:118-120` is pinned.
- **PROPOSED type contracts:** `expectTypeOf(retryAfterMs).toEqualTypeOf<number | undefined>();` on a captured `ProviderError.retryAfterMs`.
- **Note:** if the seam is rejected, the minimal contract-preserving alternative is to assert only `>= 0` for the date branch, but that is explicitly weaker and is not recommended.

## F-05 — Medium-High — RNG coordinate validation and small distribution branches unasserted

- **Evidence:** `src/farmbench/core/rng.ts:114-119` (`rngPhaseCoordinate`), `:524-532` (`validateCoordinates`), `:297-301` (`choice` hole), `:452-454` (`gamma` scale=0) are uncovered in both focused runs. The exact messages `year index must be a non-negative safe integer`, `RNG phase identity parts must not be empty`, `seed/stream/phase must not be empty`, `choice candidate array contains a hole`, and `gamma shape must be positive and scale non-negative` appear in **0 test files**. `uniform` is seed/addressed by day, phase and index per `lat.md/design-decisions.md#Determinism first`, so coordinate rejection is part of that contract.
- **Effect:** A bad year index or an empty stream from a caller would currently be validated but no test proves it; a regression to silent acceptance would corrupt seed addressing and break replay in a way only a golden hash would reveal.
- **PROPOSED Fix — tests:**
  - Target `tests/unit/core/rng.test.ts`, extend `counter-based RNG` (reuse `// @lat: [[unit-core#Core unit tests#counter-based RNG]]`) with a fixed seed `'rng-boundary-1'`:
    - `expect(() => rngPhaseCoordinate(-1, 'morning', 'crop', 'corn')).toThrow('year index must be a non-negative safe integer')`.
    - `expect(() => rngPhaseCoordinate(Number.MAX_SAFE_INTEGER + 1, 'morning', 'crop', 'corn')).toThrow` with the same message.
    - Empty `phase`, `entityType`, and `entityId` each → `RNG phase identity parts must not be empty`.
    - `uniform('', 'weather', 1, 'morning', 0)` → `seed must not be empty`; `uniform('rng-boundary-1', '' as RNGStream, 1, 'morning', 0)` → `stream must not be empty`; `uniform('rng-boundary-1', 'weather', 1, '', 0)` → `phase must not be empty`.
  - Target `tests/unit/core/rng-distributions.test.ts`, extend `counter RNG distributions` (reuse `// @lat: [[unit-core#Core unit tests#counter RNG distributions]]`):
    - Sparse array `const sparse: string[] = []; sparse.length = 1;` → `choice(sparse, 'rng-boundary-1', 'scenario', 1, 'morning', 0)` throws `choice candidate array contains a hole` (deterministic: length 1 forces index 0).
    - `expect(gamma(2, 0, 'rng-boundary-1', 'livestock', 1, 'night', 0)).toBe(0)` (`:452-454`).
    - `expect(() => gamma(0, 1, ...)).toThrow('gamma shape must be positive and scale non-negative')` (`:449-451`).
  - Error codes: `RangeError` for all. No `FarmBenchError` involved.
  - Spec update: bump the test counts at `lat.md/tests/unit-core.md:61` (5→8, three added tests) and `:55` (4→6, two added tests); no new spec section needed because both describes already exist.
- **PROPOSED type contracts:** existing `expectTypeOf(uniform).parameter(1).toEqualTypeOf<RNGStream>()` and `expectTypeOf(rngPhaseCoordinate).returns.toBeString()` stay; add `expectTypeOf(gamma).returns.toBeNumber();` and `expectTypeOf(choice<string>).returns.toBeString();`.

## F-06 — Medium — fallback-warning scope semantics are untested

- **Evidence:** `withFallbackWarnings`/`recordFallbackWarning` are referenced only once in tests — a single inline happy path at `tests/unit/zz-todo-v3-contracts.test.ts:369-380`. The no-op outside a scope (`src/farmbench/core/fallback-warnings.ts:25`), nested-scope isolation, and `AsyncLocalStorage` propagation across `await` are unasserted. Production emitters call `recordFallbackWarning` directly at `engine/compliance.ts:260`, `engine/crop-operations.ts:608`, and `engine/spatial/grid-tick.ts:848`; the only scope is `season/attempt.ts:344`. `lat.md/error-model.md#Fallback warnings` says degradations must be recorded, not swallowed, and travel into manifests.
- **Effect:** If the sink were accidentally shared globally instead of scoped to an attempt, warnings could leak between runs and poison manifests; if the scope were dropped, degraded physics would become silent. Neither fails an existing test.
- **PROPOSED Fix — tests:**
  - Target: new `tests/unit/core/fallback-warnings.test.ts`, describe `fallback warning scopes` with `// @lat: [[unit-core#Core unit tests#fallback warning scopes]]`.
  - `expect(() => recordFallbackWarning({ code: 'OUTSIDE', source: 'test', message: 'm' })).not.toThrow()` — no active sink means no push (`:25`).
  - Nested isolation: outer and inner arrays; outer gets `w1`/`w3`, inner gets only `w2` when `withFallbackWarnings(inner, ...)` is called inside `withFallbackWarnings(outer, ...)`.
  - Async propagation: `await withFallbackWarnings(asyncWarnings, async () => { await Promise.resolve(); recordFallbackWarning(w); });` then assert exactly one entry.
  - No seed (no RNG). Error codes: none; these are warning records with `code`, `source`, `message`.
  - Spec: add leaf `## fallback warning scopes` to `lat.md/tests/unit-core.md` with leading paragraph "Verifies that fallback warnings are scoped to the current attempt, no-op outside a scope, and isolated across nested and asynchronous scopes." plus `Covers [[tests/unit/core/fallback-warnings.test.ts]] with 1 test.`
- **PROPOSED type contracts:** `expectTypeOf(FallbackWarning).not.toBeAny();`, `expectTypeOf(withFallbackWarnings).returns.toBeNumber();` (numeric callback fixture), `expectTypeOf(recordFallbackWarning).returns.toBeVoid();`.

## F-07 — Medium — bounded RNG prefix cache has no eviction regression test

- **Evidence:** `prefixCache` eviction at `src/farmbench/core/rng.ts:165-167` is uncovered in every focused run. `lat.md/design-decisions.md#Resource discipline` documents that `uniform` reuses a bounded prefix cache; `MAX_PREFIX_CACHE_ENTRIES = 1024` at `rng.ts:130`. No test generates >1024 distinct (seed, stream) prefixes.
- **Effect:** A change to eviction order or cache key framing could make a draw depend on call history. That would break seed-addressing (`design-decisions.md#Determinism first`) and could be invisible to the pinned vectors, which use few prefixes.
- **PROPOSED Fix — tests:**
  - Target: `tests/property/core/rng-calibration.test.ts`, new describe `RNG prefix cache boundedness` with `// @lat: [[property-core#Core property tests#RNG prefix cache boundedness]]`.
  - Fixed fast-check seed: `fc.assert(fc.property(fc.integer({ min: 0, max: 50 }), (offset) => { ... }), { seed: 1, numRuns: 20 })`. In each run compute `expected = uniform('cache-anchor', 'weather', 7, 'night', 3)`, then draw 1100 distinct seeds `'cache-fill-${offset}-${i}'` to force eviction, then assert `uniform('cache-anchor', 'weather', 7, 'night', 3) === expected`. Also assert the redraw equals the value from a fresh process path (the existing cross-process test pattern at `rng.test.ts:51-63` can be reused) for one representative seed.
  - No wall-clock. Error codes: none.
  - Spec: add leaf `## RNG prefix cache boundedness` to `lat.md/tests/property-core.md` with leading paragraph "Verifies that evicting the bounded RNG prefix cache never changes a seed-addressed draw." plus `Covers [[tests/property/core/rng-calibration.test.ts]] with 1 test.`
- **PROPOSED type contracts:** `expectTypeOf(uniform).parameter(1).toEqualTypeOf<RNGStream>();`, `expectTypeOf(uniform).returns.toBeNumber();`.

## F-08 — Medium — result-code predicates and `queued`/`partial` status are unasserted

- **Evidence:** `isBoundaryResultCode` (`tool-codes.ts:517-519`) has 0 direct test references; it is used indirectly via `toolStatusForCode` (`registry-types.ts:315`). `canonicalToolCode`'s identity branch (`:540-541`) and the full `LEGACY_TOOL_CODE_ALIASES` table (`:54-62`) are only sampled (3 aliases at `boundary.test.ts:102-106`). `toolStatusForCode` is asserted for `OK`, `HARNESS_ERROR`, unknown, and all domain rejections (`insurance-readiness-fixes.test.ts:14-28`) but never for `QUEUED → 'queued'` or `PARTIAL_FILL → 'partial'` (`registry-types.ts:307-308`). `lat.md/error-model.md#Tool result codes` documents both the alias normalization and the five agent-visible statuses.
- **Effect:** A predicate membership typo would silently change an agent-visible status from `queued` to `rejected`/`error`, changing agent behavior without failing a test.
- **PROPOSED Fix — tests:**
  - Target `tests/unit/tools/boundary.test.ts`, extend `result-code inventory` or add describe `result-code predicates` with a new `// @lat:` backlink:
    - `expect(isBoundaryResultCode('BATCH_TOO_LARGE')).toBe(true)`, `isBoundaryResultCode('OK') === true`, `isBoundaryResultCode('CLAIM_LATE') === false`.
    - `expect(canonicalToolCode('VALIDATION_ERROR')).toBe('VALIDATION_ERROR')` (identity branch), plus a loop over `Object.entries(LEGACY_TOOL_CODE_ALIASES)` asserting each mapping.
    - `expect(toolStatusForCode('QUEUED')).toBe('queued')` and `expect(toolStatusForCode('PARTIAL_FILL')).toBe('partial')` (these two can live in `insurance-readiness-fixes.test.ts`, where `toolStatusForCode` is already imported).
  - Pure tables; no seed. Error codes are the literal strings above.
  - Spec: if a new describe is added, add leaf `## result-code predicates` to `lat.md/tests/unit-tools.md` with leading paragraph "Verifies boundary-code membership, canonical-code identity, and the `queued`/`partial` agent-visible status mapping." plus `Covers [[tests/unit/tools/boundary.test.ts]] with 1 test.`; otherwise bump the existing section's test count.
- **PROPOSED type contracts:** `expectTypeOf(isBoundaryResultCode).not.toBeAny();`, `expectTypeOf(LEGACY_TOOL_CODE_ALIASES).not.toBeAny();`, `expectTypeOf(toolStatusForCode).returns.toEqualTypeOf<ToolStatus>();`.

## F-09 — Medium — legacy `quantity` mirroring and arg readers untested

- **Evidence:** `normalizeToolArgKeys` legacy-quantity branch at `src/farmbench/tools/registry-types.ts:275-285` is uncovered with the full relevant test set (`tool-arg-keys.test.ts` + `boundary.test.ts` + `insurance-readiness-fixes.test.ts` → 80.49% lines, uncovered `136-145,150-157,162-166,277-285`). `tests/unit/tools/tool-arg-keys.test.ts` covers snake_case id mirroring and `dry_run` but never `quantity`. `requiredStringArg`/`requiredNumberArg`/`optionalStringArg` (`:136-166`) throw `ToolInputError` but have no production callers and only a regex mention in `schema-handler-parity.test.ts:234`; `lat.md/error-model.md#Error taxonomy` defines `ToolInputError` as the input-rejection type.
- **Effect:** A legacy `quantity` arg sent by an agent could be silently dropped (or misrouted to `quantityKg` for a water call), degrading the action while returning a success code — a domain behavior bug with no test signal.
- **PROPOSED Fix — tests:**
  - Target `tests/unit/tools/tool-arg-keys.test.ts`, extend `tool arg keys` (reuse its `// @lat: [[unit-tools#Tool unit tests#tool arg keys]]`):
    ```ts
    expect(normalizeToolArgKeys({ quantity: 5, action: 'water' })).toMatchObject({ quantityL: 5 });
    expect(normalizeToolArgKeys({ quantity: 5 })).toMatchObject({ quantityKg: 5 });
    expect(normalizeToolArgKeys({ quantity: 5, quantityKg: 9 })).toMatchObject({ quantityKg: 9 });
    expect(normalizeToolArgKeys({ quantity: Number.NaN })).toEqual({ quantity: Number.NaN });
    ```
  - In a new `boundary argument readers` describe (new backlink, new spec leaf in `lat.md/tests/unit-tools.md`): `requiredStringArg({}, 'x')` throws `ToolInputError` with `tool argument "x" must be a non-empty string`; `requiredNumberArg({ x: '1' }, 'x')` throws `tool argument "x" must be a finite number`; `optionalStringArg({ x: '' }, 'x')` returns `undefined`.
  - Pure; no seed. Spec count at `lat.md/tests/unit-tools.md:265` (5 tests) must be bumped if tests are added to the existing describe.
- **PROPOSED type contracts:** `expectTypeOf(requiredStringArg).returns.toBeString();`, `expectTypeOf(optionalStringArg).returns.toEqualTypeOf<string | undefined>();`, `expectTypeOf(ToolInputError).not.toBeAny();`.

## F-10 — Low — defensive RNG branches are structurally unreachable; accepted gaps

- **Evidence:** `framePart` >4 GiB check (`rng.ts:139-141`), Poisson inverse-CDF non-convergence (`:336-339`), beta normalization failure (`:394-396`), and gamma attempt-limit (`:512-513`) have no tests and cannot be reached with valid, finite inputs at the documented parameter ranges (Poisson mean ≤ 700, gamma scale > 0 so beta samples are positive).
- **Effect:** negligible at valid inputs; these are defensive guards against implementation or memory faults, not domain behaviors.
- **PROPOSED Fix:** **no test proposed.** Record as accepted uncovered lines in the coverage ledger so a future reviewer does not mistake them for an oversight. Do not contort a test to allocate a >4 GiB string or to force 10,000 rejected gamma proposals. This is the "raise coverage where it changes risk" judgment requested by the spec.

## F-11 — Info (blocker) — baseline validation is already red

- **Evidence:** `lat check` reports 14 errors, including six test `@lat:` backlinks with no matching spec section (`w6-livestock-environment.test.ts:41`, three in `wave-i-certifications-programs.test.ts`, `p0-land-integrity.test.ts:106`), three nonexistent symbols in `lat.md/machinery-labor.md`/`weather.md`, one missing repository link in `agent-readiness.md`, and two >250-character leading paragraphs. Full `bun test` exceeded 480 s and showed two unrelated failures before termination (apiary opportunity order, 5 s tick timeout). `bun run types` passed.
- **Effect:** The `require-code-mention: true` enforcement is currently inconsistent, so a developer adding a new spec cannot rely on a green baseline; the two full-suite failures make "run twice" verification noisy under load.
- **PROPOSED Fix:** **no repository change in this analysis.** Treat these as prerequisites for the implementation phase: repair the six dangling backlinks (either add the missing `lat.md/tests/**` leaf sections with descriptions or correct the links), fix the broken source-symbol links and long paragraphs, and triage the two full-suite failures separately. Do not loosen the failing tests to make a check pass.

---

## Recommended implementation order

1. **F-01, F-02** — restore typed-fault and persisted-boundary assertions first; both are cheap, pure, and guard fail-loud contracts.
2. **F-03, F-04** — pin the provider taxonomy and add the injected-clock seam so the retry-after contract becomes deterministic.
3. **F-05, F-07** — close RNG coordinate validation and cache-eviction coverage before touching RNG internals.
4. **F-06, F-08, F-09** — pin warning scoping and tool-arg/status seams.
5. **F-11** — clear baseline `lat check` and full-suite failures before claiming a green validation gate; F-10 stays documented as accepted.

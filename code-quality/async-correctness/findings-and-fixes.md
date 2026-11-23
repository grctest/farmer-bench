# Findings and fixes — async correctness

Severity-ranked, source-verified findings from a read-only audit of FarmBench's
asynchronous paths against `code-quality-prompts/15-async-correctness.md` and
the design intent in `lat.md/scripts-and-tooling.md`, `lat.md/providers.md`,
`lat.md/error-model.md`, `lat.md/persistence-formats.md`,
`lat.md/provenance-integrity.md`, `lat.md/season-workflows.md`, and
`lat.md/design-decisions.md#Determinism first`.

"Source-verified" means each symbol, its current behavior, its call sites, and
its ordering/timing contract were read in `src/`, `tests/`, and `lat.md/`.
**No repository file was changed.** Every **Fix** below is a PROPOSED change
(text only) for a later, separate implementation request. No live model
provider was invoked; all probes were offline or read-only.

## Summary table

| ID | Severity | Finding | Files / steps |
|---|---|---|---|
| F-01 | **High** | `classifyProviderError` is not idempotent: the session seam re-classifies an already-typed `ProviderError`, dropping `retryAfterMs` and flipping a non-retryable abort to `retryable: true`. Runtime probe confirms both. | `providers/types.ts:129-211`, `providers/session.ts:679,763-766`, `providers/{openrouter,ollama}.ts` · 3 |
| F-02 | **Medium** | Every scored inference races two nested `withProviderTimeout` wrappers (adapter + session), duplicating timers and abort listeners; ownership of the deadline is undocumented. | `providers/transport.ts:48-99`, `providers/{openrouter,ollama}.ts:107-132`, `providers/session.ts:632-654` · 2,3 |
| F-03 | **Medium** | Wall-clock-derived `latencyMs` is folded into `attemptContentHash` and `archiveSeal`, so provenance seals are not reproducible across runs of the same seed (state hashes are unaffected). | `season/manifests.ts:34-58`, `season/attempt.ts:458,506-508,551,606,666`, `providers/session.ts:630,698-700`, `providers/{openrouter,ollama}.ts` · 5 |
| F-04 | **Medium-Low** | The floating-promise gate only inspects `ExpressionStatement` nodes; async callbacks passed to promise-ignoring APIs would pass CI. Biome's nursery rule is (correctly) not enabled, so no second layer exists. | `scripts/check-floating-promises.ts:24-49`, `biome.json:10-29` · 1,2 |
| F-05 | **Low** | `readRetryAfterMs` converts HTTP-date `Retry-After` with `Date.now()` — correct in itself, but the computed hint is currently lost before backoff (coupled to F-01); document as evidence-only. | `providers/types.ts:104-126`, `providers/session.ts:763-766` · 3,5 |
| F-06 | **Info (works)** | Strong controls: zero floating promises, zero `void promise`; all fs/store writes awaited and transactionally ordered; parallel attempts re-sorted by runId before manifest assembly; timers/listeners cleared in `finally`; state hash excludes wall clock (seed-1 probe stable). | all · 1,2,4,5,6 |
| F-07 | **Info (env)** | Validation baseline: floating-promises/types/lint PASS, focused 74-test subset PASS, seed-1 determinism PASS; full `bun test` and `bun run check` hit sandbox timeouts/unrelated failures; `lat check` unavailable. | `step-6-validation.md` · 6 |

---

## F-01 — High — `classifyProviderError` loses typed retry hints at the session seam

- **Evidence:** `src/farmbench/providers/types.ts:129-211` defines
  `classifyProviderError(provider, error)` with **no**
  `if (error instanceof ProviderError) return error;` short-circuit. It reads
  `status` via `(error as { status?: unknown })?.status` (`:137`) and `code` via
  `(error as { code?: unknown })?.code` (`:175`), then constructs a fresh
  `ProviderError` from message/code regexes (`:177-210`). A `ProviderError`
  carries `.code` but no `.status`, so its original `retryable` and
  `retryAfterMs` fields (`:57-61`) are never copied into the replacement.

  Both adapters already classify before throwing:
  `providers/openrouter.ts:164-167` and `:201-204`;
  `providers/ollama.ts:136-139` and `:175-178`. The session then classifies
  **again** at `providers/session.ts:679`
  (`const classified = classifyProviderError(adapter.name, error);`) inside the
  `catch` around `withProviderTimeout(adapter.invoke(...))` (`:632-654`). The
  classified value drives retry decisions at `:752-755` and the backoff at
  `:763-766` (`Math.max(backoffMs, classified.retryAfterMs ?? 0)`).

  Read-only runtime probe (see `step-3-handle-failures.md` §3.3):

  ```
  input:    new ProviderError('TIMEOUT', 'openrouter', '... aborted', false)
  output:   { code: 'TIMEOUT', retryable: true }
  input:    new ProviderError('RATE_LIMIT', 'openrouter', 'rate limited', true, 5000)
  output:   { code: 'RATE_LIMIT', retryable: true, retryAfterMs: undefined }
  ```

  `lat.md/error-model.md#Provider failures` states "`ProviderError` carries a
  stable code and retry hint" and "Retryability and retry-after drive retries";
  `lat.md/providers.md#Retries, telemetry, and evidence` repeats the contract.
- **Effect:** (1) A server-advertised `retryAfterMs` produced at the adapter
  boundary is discarded before the only backoff calculation, so a rate-limited
  provider's own delay is ignored. (2) A non-retryable operator-abort TIMEOUT
  from `providers/transport.ts:60-67` is reclassified as retryable. Today this
  is contained by the independent `isAborted(options.signal)` guards at
  `session.ts:695-697` and `:752-758`, so no abort is actually retried — but the
  typed `ProviderError` contract is violated at the exact seam that owns retry
  scheduling, and any future caller that trusts `classified.retryable` alone
  would retry an aborted request.
- **Fix — PROPOSED:**
  - At the start of `classifyProviderError` (`providers/types.ts:132`), add
    `if (error instanceof ProviderError) return error;`. This makes the
    `instanceof` checks already present in both adapters the single
    classification point and preserves both `retryable` and `retryAfterMs`
    through `session.ts:679`.
  - Alternative if re-normalization is desired: branch on
    `error instanceof ProviderError` and rebuild with
    `retryable: error.retryable` and `retryAfterMs: error.retryAfterMs`
    explicitly; do not leave the fields implicit.
  - Add a regression test under `tests/unit/providers/` (no live provider)
    asserting: (a) `classifyProviderError('p', typedError) === typedError` or
    an equal instance preserving `retryable`/`retryAfterMs`; (b) the backoff
    path at `session.ts:763-766` uses a preserved `retryAfterMs`; (c) HTTP/SDK
    errors with no `ProviderError` wrapper still classify exactly as today.
  - Do **not** change retry semantics, abort handling, transcript evidence, or
    result values to silence this — the fix restores the documented contract.

## F-02 — Medium — Two nested timeout wrappers per scored inference

- **Evidence:** `providers/transport.ts:1-8` states that both adapters
  "previously shipped near-identical withTimeout wrappers; this module owns the
  single implementation." Yet `OpenRouterProvider.invoke`
  (`providers/openrouter.ts:127-132`) and `OllamaProvider.invoke`
  (`providers/ollama.ts:107-112`) each call `withProviderTimeout` on the SDK
  promise, and `listModels` does the same (`openrouter.ts:182-186`,
  `ollama.ts:153-157`). `providers/session.ts:632-654` then wraps the entire
  `adapter.invoke(...)` in `withProviderTimeout` again. Each call registers an
  `AbortSignal` listener and a `setTimeout` (`transport.ts:69-99`). The inner
  wrapper receives `signal: request.signal` — the `attemptSignal` composed at
  `session.ts:626-629` — while the outer receives `options.signal` (operator
  only).
- **Effect:** Two timers and two abort listeners exist per scored request. This
  is not a leak — every path clears them in `finally` (`transport.ts:96-99`)
  — and the outer race wins abort classification, so today's behavior is
  correct. But the "single implementation" claim describes the helper, not its
  application; the doubled cancellation surface makes ownership of the
  deadline ambiguous and could change which rejection is classified first if
  timeout hints are ever layered.
- **Fix — PROPOSED:**
  - Decide and document one owning layer. Recommended: keep the session-level
    wrapper (`session.ts:632-654`) as the single deadline for scored inference;
    remove `withProviderTimeout` from adapter `invoke` and `listModels`
    (`openrouter.ts:127-132,182-186`, `ollama.ts:107-112,153-157`), passing
    `request.signal`/`request.timeoutMs` straight into the SDK call. Retain the
    wrapper in `preflight` (`ollama.ts:186-190`) where there is no session
    caller. Alternative: keep adapter-level timeouts and remove the session
    wrapper, forwarding `options.timeoutMs` instead.
  - State the owner explicitly in `lat.md/providers.md#Adapters` and
    `#Retries, telemetry, and evidence`.
  - Do **not** change which layer aborts the underlying SDK call without
    re-verifying the `timedOut` / `operatorAborted` / `underlyingAborted`
    evidence recorded at `session.ts:745-750` and the offline telemetry tests in
    `tests/unit/providers/`.

## F-03 — Medium — Wall-clock latency is inside the manifest content hash and archive seal

- **Evidence:** `season/manifests.ts:34-42` computes
  `attemptContentHash(manifest)` as `canonicalHash(core)` after removing only
  `contentHash` (`:39-41`); `:48-58` folds those hashes into `archiveSeal`.
  `season/attempt.ts:458` declares `latencyMs`, `:506-508` sums
  `entry.latencyMs` from each `ProviderDayResult`, and `:551` puts it in the
  manifest core; `:606` and `:666` store the resulting `contentHash` before and
  after archive sealing.

  The latency values are wall-clock derived: `providers/openrouter.ts:100,152`
  and `providers/ollama.ts:71,126` use `Date.now() - started` for successful
  responses; `providers/session.ts:630,698-700` uses
  `Math.ceil(performance.now() - attemptStartedAt)` for failed attempts
  (written as `latencyMs` at `:731`). Meanwhile `generatedAt` is deliberately
  injectable (`season/orchestration.ts:129-130`,
  `season/manifests.ts:64,120-126`) "for reproducible artifact comparisons" and
  sits on the bundle, not in `attemptContentHash`.

  `lat.md/design-decisions.md#Determinism first`: "wall-clock time is excluded
  from state and hashing." `lat.md/provenance-integrity.md#Canonical hashing`:
  canonical hashes give stable identity.
- **Effect:** Two runs with the same seed and model but different real latency
  yield different `contentHash` and `archiveSeal`, defeating cross-run seal
  comparison. Environment-dependent evidence strings (`attemptWarnings`,
  `telemetryErrors`, `observerErrors`, `contextError`, added at
  `attempt.ts:566-579`) are hashed for the same reason and should be reviewed
  together. State hashes and scores remain deterministic — the fixed-seed probe
  in `step-6-validation.md` §6.8 produced an identical `finalHash` twice — so
  rankings and golden tests are unaffected.
- **Fix — PROPOSED:**
  - Introduce an explicit scored-core projection for `attemptContentHash`
    (`season/manifests.ts:34-42`) that includes every ranking/provenance field
    (`runId`, `seasonId`, `provider`, `modelKey`, `seed`, `baseSeed`, `outcome`,
    `failureClass`, `score`, `navCents`, `navBasis`, `openingNavCents`,
    `stateHash`, `usage`, `promptTemplateHash`, `modelSettings`, `conduct`,
    `stewardship`) and excludes non-deterministic telemetry (`latencyMs`, and
    on review `attemptWarnings`/`telemetryErrors`/`observerErrors`/
    `contextError`).
  - Equivalently, keep `latencyMs` on `AttemptManifest` but move it into a
    sibling evidence object omitted from hashing — the same separation used for
    `generatedAt` at the bundle level.
  - Add a test beside `tests/unit/season/manifest-seal.test.ts:115-121` asserting
    two manifests differing only in `latencyMs` hash identically while a
    `navCents` change still changes the hash (the existing test at `:120` only
    covers the latter).
  - Do **not** alter `core/canonical.ts#canonicalHash`, state hashing, or the
    no-op golden fixtures.

## F-04 — Medium-Low — Floating-promise gate has a known structural blind spot

- **Evidence:** `scripts/check-floating-promises.ts:28-49` visits only
  `ts.isExpressionStatement(node)` and explicitly skips
  `ts.isVoidExpression(node.expression)`. Promise detection uses the
  compiler-resolved `Promise` symbol/alias or a `then` property (`:33-37`).
  `biome.json:10-29` never enables `noFloatingPromises`, so there is no second
  line of defense. The gate passes today (`No floating promises found`), and
  source greps found zero `forEach(async`, `.map(async`, or async
  event-handler registrations — but those shapes are not expression statements
  and would not be flagged if introduced.
  `lat.md/scripts-and-tooling.md#Static type and module gates` explains why
  Biome's rule is avoided (the `fc.assert` overload false positive) but not
  this residual gap.
- **Effect:** A future contributor can pass an `async` callback to a
  promise-ignoring API and leave a rejection unhandled without failing CI —
  exactly the class of bug this audit is meant to prevent. No current code is
  affected.
- **Fix — PROPOSED:**
  - Extend `scripts/check-floating-promises.ts` with a second visitor that flags
    call expressions whose argument is an `async` arrow/function expression
    while the callee is a known promise-ignoring API (at minimum
    `Array.prototype.forEach`), excluding legitimate void callbacks and
    `Promise` executors. Report in the same `floating promise: ...` format.
  - Alternatively (or additionally), add a fixture test that feeds such a
    snippet through the checker and asserts a nonzero exit, so the gate's own
    coverage is pinned.
  - Document the residual gap in `lat.md/scripts-and-tooling.md#Static type and
    module gates`.
  - Do **not** enable Biome's nursery rule — the documented `fc.assert` false
    positive remains a valid reason to avoid it.

## F-05 — Low — HTTP-date `Retry-After` conversion is correct but its hint is currently discarded

- **Evidence:** `providers/types.ts:104-126` `readRetryAfterMs` reads numeric
  seconds/milliseconds and HTTP-date strings, returning
  `Math.max(0, date - Date.now())` at `:125`. This is the appropriate use of
  wall clock for an absolute server date. However, when the adapter's
  `classifyProviderError` stores the computed value on a `ProviderError`
  (`:75-77`), the session's second classification (F-01) drops it before
  `session.ts:764-766`.
- **Effect:** No timing enters state or a hash. The only effect is that a
  date-based retry hint cannot reach the backoff until F-01 is fixed.
- **Fix — PROPOSED:** no change to `Date.now()` at `types.ts:125`. Fix F-01 so
  the value survives, then add one sentence to
  `lat.md/providers.md#Retries, telemetry, and evidence` noting that HTTP-date
  hints are converted with wall clock and are transport evidence only. Ranked
  Low because it is a documentation/verification item once F-01 lands.

## F-06 — Info (works) — controls already in place (do not regress)

- **Evidence:**
  - Zero floating promises (`bun run floating-promises` PASS); zero
    `void <promise>` — all 56 `void` expressions are unused-variable
    suppression; zero `forEach(async`/`.map(async` in `src/` and `scripts/`.
  - `providers/transport.ts:96-99` clears the timer and removes the abort
    listener in `finally`; `runner/semaphore.ts:93-101` release tokens are
    idempotent; `session.ts:346-359` `sleepAbortable` resolves on abort.
  - All persistence writes awaited in sequence:
    `season/attempt.ts:621-656`, `persistence/archive.ts:130-216`,
    `persistence/atomic-write.ts:14-86`, `persistence/run-manager.ts:64-132`.
    SQLite writes are transactional (`run-store.ts:318-337`, `:1128-1157`).
  - Parallelism is re-sorted by `runId` before manifest assembly
    (`orchestration.ts:408-414`, `:457-463`).
  - Every telemetry store hook is individually `try/caught` and becomes bounded
    evidence (`session.ts:285-306,371-387,431-440,611-622,663-694`).
  - `withFallbackWarnings` returns the promise so `AsyncLocalStorage` context
    spans the attempt (`core/fallback-warnings.ts:16-21`,
    `season/attempt.ts:344-354`); `cli.ts:218-219` uses top-level await for the
    exit code.
  - State hash excludes wall clock: two seed-1 CLI runs produced the identical
    `finalHash` (`step-6-validation.md` §6.8).
- **Effect:** These are the guarantees the proposed fixes must preserve.
- **Fix — none.** Recorded so F-01…F-04 are applied without weakening them.

## F-07 — Info (environment) — validation baseline

- **Evidence:** captured in `step-6-validation.md`. `bun run floating-promises`
  → `No floating promises found`, exit 0. `bun run types` → `tsc --noEmit`,
  exit 0. `bun run lint` → 1183 files, 0 errors, 295 warnings, 1 info, exit 0.
  Focused async/determinism subset → 74 pass / 0 fail / 1662 assertions,
  exit 0. Fixed-seed CLI → identical hashes across two runs. `bun run check`
  reached the chained gates but hit a 600 s ceiling at the `test` stage; full
  `bun test` showed an unrelated apiary-observation mismatch and a 5 s timeout,
  then hit the same ceiling. `lat` CLI is absent and the `lat_check` MCP tool
  returned `Check failed` with no detail.
- **Effect:** No validation failure is attributable to the audit, which wrote
  only Markdown. A post-implementation run must be done in a healthy
  environment before merging any fix.
- **Fix — PROPOSED (process, not code):** after implementation, run
  `bun run floating-promises`, `bun run types`, `bun run lint`, `bun run check`,
  the focused async/determinism subset, and `lat check` in an environment with
  a working `lat` CLI and stable Bun runtime. Treat the apiary and timeout
  failures as known sandbox artifacts and confirm they disappear there.

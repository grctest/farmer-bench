# Findings and fixes — async correctness (v2)

Severity-ranked, source-verified findings from a **read-only** audit of
FarmBench's async paths against `code-quality-prompts/15-async-correctness.md`.
"Source-verified" means every symbol, call site, and ordering/hashing contract
below was re-read in current `src/`, `scripts/`, and `lat.md/`. The earlier
`code-quality/async-correctness/` report was used only as a light cross-check.

**No repository file was changed.** Every **Fix** is a PROPOSED text-only change
for a separate, operator-authorized implementation request. No live model
provider was invoked and no command-based validation was run (per operator
instruction).

## Summary table — in-scope findings

| ID | Severity | Finding | Evidence anchors | Step |
|---|---|---|---|---|
| A-01 | **High** | The earlier latency-in-hash fix is incomplete: `attemptContentHash` still seals `archivePath`, `archiveDigest`, `harnessErrors[].stack`, and transient context/preflight fields, so persisted-run seals are not reproducible. | `season/manifests.ts:27-70,98-104`; `season/attempt.ts:723-732`; `persistence/archive.ts:43-49,137-158` | 5 |
| A-02 | **Medium** | Double `withProviderTimeout` wrappers remain on every scored inference; ownership is documented as "deferred", not consolidated. | `transport.ts:9-11,52-104`; `openrouter.ts:127-132`; `ollama.ts:107-112`; `session.ts:652-677` | 2,3 |
| A-03 | **Medium** | `invokeBatch` throw path uses the raw thrown message as `errorCode` and classifies internal faults as `agent_failure`, bypassing typed harness classification. | `session.ts:843-890`; `dispatcher.ts:1384-1407`; `tool-codes.ts:665-679` | 3 |
| A-04 | **Medium-Low** | Three bare `catch {}` blocks in attempt recovery discard `failManagedRun`/`close` failures — no typed evidence, possible leftover lock. | `season/attempt.ts:741-769`; `run-manager.ts:104-120` | 3,4 |
| A-05 | **Low** | Floating-promise gate's new async-callback arm covers only `forEach` on six collection receivers; `map`, event emitters, custom receivers, and async `Promise` executors remain blind spots. | `scripts/check-floating-promises.ts:26-36,57-70,102-114`; `biome.json:10-29` | 1 |
| A-06 | **Low (latent)** | `ProviderTelemetryStore` hooks are typed `void`; an async implementation would float un-awaited and escape the gate. Current SQLite implementation is synchronous, so no live bug. | `session.ts:134-150,387-404,630-717`; `run-store.ts:617-708` | 2 |
| A-07 | **Info** | Earlier low-severity documentation follow-up (HTTP-date `Retry-After` is evidence-only) was not applied to `lat.md/`; the code itself is correct. | `types.ts:104-129`; `lat.md/providers.md:31-35` | 3,5 |

## Verified-fixed / do-not-regress findings

| ID | Severity | Status | Evidence |
|---|---|---|---|
| A-08 | **Info (works)** | Earlier top finding fixed: `classifyProviderError` short-circuits typed errors; adapters classify once; gate has an async-callback visitor; all persistence writes awaited/ordered; parallel outcomes re-sorted by `runId`; timers/listeners cleared in `finally`. | `types.ts:137`; `openrouter.ts:164-167`; `ollama.ts:136-139`; `scripts/check-floating-promises.ts:102-114`; `attempt.ts:686-722`; `orchestration.ts:408-472`; `transport.ts:100-103` |
| A-09 | **Info (blocked)** | Command-based validation intentionally skipped per operator instruction; no PASS/FAIL output exists for this audit. | [step-6-validation.md](step-6-validation.md) |

---

## A-01 — High — Determinism fix is incomplete: environment/time still inside the seal

**Evidence.** `season/manifests.ts:27-70` defines `SCORED_ATTEMPT_FIELDS` and
`:78-89` projects it into `attemptContentHash` (`:98-104`). The comment at `:27`
claims "wall clock is excluded" and excludes `latencyMs`, `attemptWarnings`,
`contextError` — but the allow-list still contains:

- `archivePath` (`:63`) — `season/attempt.ts:723` sets it to
  `join(opened.directory, 'archive.json')`, an absolute path derived from
  `dataDir`.
- `archiveDigest` (`:64`) — `season/attempt.ts:727` sets it to
  `archive.rootHash`. `buildRunArchive` hashes every file in the run directory
  (`persistence/archive.ts:137-158`); `TRANSIENT_FILES` excludes only WAL/SHM
  and `run.lock` (`:43-49`), so `run.sqlite` is hashed with its wall-clock
  `created_at` rows (`run-store.ts:324,431-438,617-645,647-708,866-869,982-993`;
  `snapshot-storage.ts:84-93`; `run-manifest.ts:63`).
- `harnessErrors` (`:66`) — `HarnessFault.stack` is an environment-specific
  stack (`core/errors.ts:159-164,183-193`).
- `contextSource`/`contextTokens`/`contextDegraded` (`:53-55`) — a transient
  `listModels` failure produces `source: 'fallback:list-error'`,
  `contextTokens: null`, `degraded: true` (`session.ts:275-285`) which is copied
  into the manifest at `attempt.ts:561-564`. `contextError` was excluded but its
  sibling indicators were not.
- `preflight` (`:61`) — carries provider error/warning strings from transient
  failures (`orchestration.ts:501-538`, `preflight.ts:207-238`).
- `harnessError` (`:65`) — raw `error.message` from `attempt.ts:202,251`.

`writeSeasonManifest` recomputes hashes and the seal from these values
(`manifests.ts:197-213`), so two same-seed persisted attempts at different data
directories (or with different real latency-derived archive bytes) yield
different `contentHash` and `archiveSeal`. State hashes, scores, and rankings
remain deterministic (`attempt.ts:610`, `manifests.ts:76-77` only excluded the
obvious timing fields). `lat.md/design-decisions.md:7-11` requires wall clock
out of hashing.

**Fix — PROPOSED (text only).**

- Before (`season/manifests.ts:27-70`): one `SCORED_ATTEMPT_FIELDS` allow-list
  containing `'archivePath', 'archiveDigest', 'harnessError', 'harnessErrors',
  'preflight', 'contextSource', 'contextTokens', 'contextDegraded'` alongside
  scored fields.
- After: split into two lists:
  ```ts
  const SCORED_ATTEMPT_FIELDS = [ /* runId…score, navCents/navBasis,
     stateHash, usage, promptTemplateHash, modelSettings, stance, conduct,
     stewardship, simulatedDays, providerDays, phasesCompleted, counters */ ] as const;
  const EVIDENCE_ONLY_FIELDS = ['archivePath','archiveDigest','harnessError',
    'harnessErrors','preflight','contextSource','contextTokens',
    'contextDegraded','attemptWarnings','latencyMs'] as const;
  ```
  `scoredAttemptCore` (`:78-89`) keeps projecting only `SCORED_ATTEMPT_FIELDS`;
  evidence fields remain on `AttemptManifest` for audit. `archiveDigest` is
  still verified independently by `verifyRunArchiveManifest`
  (`manifests.ts:266-285`), so removing it from the hash does not weaken tamper
  detection.
- Update `writeSeasonManifest`, `readSeasonManifest` (`:260-299`) and
  `readResumableManifests` (`season/progress.ts:116-123`) together; add a
  schema/version or compatibility path so previously sealed manifests stay
  readable. Add a regression test beside
  `tests/unit/season/manifest-seal.test.ts:115-121` asserting that differences
  in `archivePath`, `archiveDigest`, or `harnessErrors[].stack` alone do **not**
  change the hash while a `navCents` change still does.
- Do **not** change `core/canonical.ts#canonicalHash`, state hashing, canonical
  system order, or golden/reference fixtures without operator approval.

## A-02 — Medium — Two timeout wrappers per scored inference (deferred, not fixed)

**Evidence.** `transport.ts:1-11` says this module owns the single timeout
implementation, then adds "Timeout ownership: the session-level wrapper is the
scored-inference deadline; adapter-level wrappers cover direct (non-session)
calls. Consolidation is deferred pending operator sign-off." Current code still
installs both: `openrouter.ts:127-132,182-186`; `ollama.ts:107-112,153-157,
186-190`; and `session.ts:652-677`. Each call registers an `AbortSignal`
listener and `setTimeout` (`transport.ts:73-99`) and clears both in `finally`
(`:100-103`). The inner wrapper receives `attemptSignal` (composed with the
operator signal at `session.ts:646-649`); the outer receives `options.signal`
(`:674`). With the earlier typed-error fix (verified at `types.ts:137`),
a non-retryable inner abort would suppress retry **if it ever won the race**;
today the outer rejects synchronously after its `onTimeout` so the retryable
outer settlement wins, but this is microtask-ordering dependent and undocumented.

**Fix — PROPOSED (text only).**

- Recommended: make adapter-level timeout the single owner and remove the
  session wrapper. Before (`session.ts:655-677`):
  ```ts
  const response = await withProviderTimeout(adapter.invoke({...}), {
    timeoutMs: options.timeoutMs, provider: adapter.name,
    signal: options.signal, onTimeout: () => attemptController.abort(),
  });
  ```
  After: `const response = await adapter.invoke({ ..., timeoutMs:
  options.timeoutMs, signal: attemptSignal });` — the adapter's existing
  wrapper (`openrouter.ts:127-132`, `ollama.ts:107-112`) bounds the call, its
  `onTimeout` aborts the SDK controller, and operator abort flows through
  `AbortSignal.any` at `session.ts:646-649`. Keep `isAborted(options.signal)`
  guards at `:718-720,775-781` unchanged.
- Alternative: keep the session wrapper as sole owner and remove adapter
  wrappers only for `invoke`, retaining `listModels`/`preflight` wrappers where
  there is no session caller.
- Update the ownership paragraph in `transport.ts:9-11` and
  `lat.md/providers.md#Adapters`/`#Retries, telemetry, and evidence` (the latter
  requires operator authorization for `lat.md/` edits).
- Re-verify offline telemetry/abort tests before merge; do not change
  `timedOut`/`operatorAborted`/`underlyingAborted` evidence at
  `session.ts:768-772` or retry counts.

## A-03 — Medium — `invokeBatch` throw path is not typed

**Evidence.** `session.ts:843-890`:
```ts
} catch (error) {
  const batchErrorCode =
    error instanceof Error ? error.message : 'INVALID_BATCH';  // :847-848
  ... errorCode: batchErrorCode, ...                            // :883
  return result('agent_failure', 'agent_failure');              // :889
}
```
`invokeBatch` awaits `invokeToolInternal` (`dispatcher.ts:1596-1604`), whose
handler exception is typed at `:1384-1407`, but helper work outside that
`try` (`observationWithSessionContext`, `boundToolResultData`,
`snapshotSessionMutable` at `:846-866`, `:1586`) can still throw. Such a
programming fault never reaches `pushHarnessError` (`:871-878`), is published
with a free-form message as `errorCode`, and returns early before the
`session.harnessErrors` check at `session.ts:970-972`. `lat.md/error-model.md:7-11,39-43`
requires typed origins and bounded harness faults.

**Fix — PROPOSED (text only).** Import `classifyToolError`
(`tools/tool-codes.ts:665-679`) and `harnessFaultFrom`/`appendHarnessFault`
(`core/errors.ts:183-203`). Replace `:847-848` with
`const classified = classifyToolError(error);`, set `errorCode:
classified.code` at `:883`, and when `classified.harness` call
`appendHarnessFault(session.harnessErrors, harnessFaultFrom(error,
'invokeBatch'))` and return `result('agent_failure', 'harness_error')`;
otherwise keep `result('agent_failure', 'agent_failure')`. Preserve the human
message only inside bounded `responsePreview` if needed. Add an offline unit
test that forces `invokeBatch` to throw a `HarnessError` and asserts the
manifest failure class is `harness_error`.

## A-04 — Medium-Low — Recovery faults are swallowed without evidence

**Evidence.** `season/attempt.ts:741-769`:
```ts
try { opened.store.writeSnapshot(...); } catch { /* best-effort */ }   // :746-753
try { await failManagedRun(...); } catch { /* preserve original */ }  // :754-763
try { await opened.close(); } catch { /* preserve original */ }       // :764-768
throw new AttemptHarnessFailure(error, {...});                        // :770-773
```
`AttemptHarnessFailure` (`:96-120`) has only `providerName`/`openingState`, so
the secondary failures never reach `orchestration.ts:369-392` or
`recordHarnessFailure` (`attempt.ts:194-254`). `opened.close()` can throw from
`store.close()` or `lock.release()` (`run-manager.ts:104-120`), so a lock may
survive while the season reports a clean `harness_error`.

**Fix — PROPOSED (text only).** Add `const recoveryFaults: HarnessFault[] = []`
before the try; in each catch, `appendHarnessFault(recoveryFaults,
harnessFaultFrom(cause, 'recoverySnapshot'|'failManagedRun'|'close'))`; extend
`AttemptHarnessFailure` with an optional `recoveryFaults` field; pass it through
`orchestration.ts:382-391` into `recordHarnessFailure` and expose it as
`harnessErrors` on the resulting manifest (bounded by `MAX_HARNESS_FAULTS`).
For a failed `close`, include an operator hint to
`forceReleaseRunLock` (`persistence/run-directory.ts:167`). Do not retry,
reseed, or change the primary failure class or result values.

## A-05 — Low — Floating-promise gate still has structural blind spots

**Evidence.** `scripts/check-floating-promises.ts:26` lists only `forEach`;
`:29-36` recognizes six collection receiver symbol names via
`checker.getTypeAtLocation` (`:50-55`); `:57-64` excludes every call under
`new Promise(...)`. `biome.json:10-29` has no `noFloatingPromises` second layer.
No current source uses an affected shape (step-1 §1.2), so this is latent.

**Fix — PROPOSED (text only).** Extend `PROMISE_IGNORING_METHODS` to include
`map` and `filter` (with an allow-list for legitimate synchronous callbacks),
extend `FOR_EACH_RECEIVERS` to typed arrays/`Iterable`, and narrow
`isPromiseExecutor` to flag an `async` executor specifically. Add a fixture
test that feeds each shape through the checker and asserts a nonzero exit.
Document the residual boundary in `lat.md/scripts-and-tooling.md#Static type
and module gates` (requires operator authorization). Do **not** enable Biome's
nursery rule — the documented `fc.assert` false positive remains valid.

## A-06 — Low (latent) — Telemetry hooks typed `void` can hide async implementations

**Evidence.** `ProviderTelemetryStore` declares `beginInferenceRequest`,
`finishInferenceRequest`, `recordProviderTurn`, `recordProviderTurns` as
returning `void` (`session.ts:134-150`). The session calls them from synchronous
`flushTurns`/`recordTurn` and inline `try/catch` blocks (`:387-404`, `:630-642`,
`:685-717`); the gate resolves the declared `void` type and sees no promise.
The only shipped implementation is synchronous SQLite (`run-store.ts:617-708`),
so nothing floats today.

**Fix — PROPOSED (text only).** Either (a) widen the hook signatures to
`void | Promise<void>` and make `flushTurns`/`recordTurn` async, awaiting each
hook and propagating rejections into `telemetryErrors` (which requires awaiting
`flushTurns()` in `result()` at `session.ts:461` and `recordTurn` call sites),
or (b) explicitly document the sync-only contract in the interface with a
comment that an async store must be wrapped by its caller. Prefer (a) for the
stated "every async path awaited" goal, then add a test with a rejecting async
hook asserting the provider outcome is unchanged and the fault is bounded.

## A-07 — Info — HTTP-date retry-hint documentation follow-up not applied

**Evidence.** `readRetryAfterMs` converts HTTP-date `Retry-After` with
`Math.max(0, date - Date.now())` (`types.ts:104-129`) and the value now survives
the typed-error short-circuit (`:137`, `session.ts:786-789`) — the code is
correct. The earlier audit proposed one sentence in
`lat.md/providers.md#Retries, telemetry, and evidence`; current
`lat.md/providers.md:31-35` has no such note.

**Fix — PROPOSED (text only, needs authorization).** Add: "HTTP-date
`Retry-After` hints are converted with wall clock at the adapter boundary and
are transport evidence only; they never enter state or a canonical hash."
No code change.

## A-08 — Info (works) — controls verified and not to regress

- `classifyProviderError` short-circuits typed errors (`types.ts:137`); adapters
  rethrow them (`openrouter.ts:164-167`, `ollama.ts:136-139`).
- Gate has an async-callback visitor (`scripts/check-floating-promises.ts:
  102-114`); no floating/no `void promise` found by static reading (step-1).
- `withProviderTimeout` clears timers/listeners in `finally` (`transport.ts:
  100-103`); `sleepAbortable` resolves on abort (`session.ts:362-375`).
- `ProviderSemaphore` release tokens are idempotent and abort-safe
  (`runner/semaphore.ts:60-110`).
- All persistence writes awaited and ordered (`attempt.ts:686-722`;
  `archive.ts:137-223`; `atomic-write.ts:14-86`); parallel outcomes re-sorted
  by `runId` (`orchestration.ts:408-414,457-463`).
- `withFallbackWarnings` returns its promise (`core/fallback-warnings.ts:16-21`)
  and tool handler faults are bounded (`core/errors.ts:183-203`).

**Fix — none.** These are the guarantees A-01…A-06 must preserve.

## A-09 — Info (blocked) — validation out of scope

Command-based validation (`bun run floating-promises`, `bun run check`,
`bun test`, determinism probes, `lat check`) was intentionally skipped per
operator instruction; this report contains static evidence only. See
[step-6-validation.md](step-6-validation.md).

## Out-of-scope blockers (not findings to implement here)

1. **Operator authorization required for source/test/config edits** — every fix
   above is text-only in this audit.
2. **`lat.md/` edits** (A-02, A-05, A-07) are protected repository files;
   propose text only, apply under a separate request.
3. **Live provider behavior** (OpenRouter/Ollama SDK timeouts, abort
   propagation, `retryAfter` headers) cannot be exercised without explicit
   operator authorization; conclusions are from adapter code and offline seams.
4. **Format compatibility** for A-01: any change to `attemptContentHash` inputs
   affects `readSeasonManifest`, `readResumableManifests`, progress journals,
   and possibly golden/reference artifacts. A version/compat decision is a
   blocker for implementation, not for this analysis.
5. **Consolidating timeouts (A-02)** is explicitly deferred pending operator
   sign-off in `transport.ts:9-11`; that sign-off is a prerequisite.

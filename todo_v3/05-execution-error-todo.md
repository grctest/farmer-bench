# Execution Unification & Error Handling Todo

Covers the dual execution paths, harness/agent error separation, telemetry
containment, batch rollback, cancellation, diagnostics, and payload limits.

Findings: CS-02, EH-01 through EH-17. Related: B-07, INT-05, INT-06.

---

## CS-02 — Unify dispatcher and direct execution paths

**Status: Confirmed · Severity: High**

### Verified divergence

`invokeToolCore` (`runner/dispatcher.ts:990+`) enforces budget, payload,
unknown tool, prerequisite, bankruptcy, phase, failure lock, arg shape,
schema, handler classification, observation projection, transcript,
idempotency, and persistence. `invokeDirectTool` (`runner/scripted.ts:900+`)
enforces only unknown tool, bankruptcy, reflection/phase, round budget, and
end-day handling, then calls the handler.

### Target

One core function with feature flags/strategies for envelope, persistence,
telemetry, and transcription. Direct mode is a thin adapter over the core, not
a second implementation.

### Checklist

- [ ] Extract shared guard pipeline into `invokeToolCore` with explicit
  precedence, documented as the single contract.
- [ ] Move end-day/phase/reflection/sleep transitions into shared helpers
  (they are currently duplicated in `dispatcher.ts` and `scripted.ts`).
- [ ] Make direct mode call the same core with `{ envelope: false,
      persist: false, transcript: false }`, or a narrow `DirectInvocation`
  wrapper that still shares guards/schema/error/observation logic.
- [ ] Ensure direct mode applies observability projection to read tools
  (B-02) and `includeYesterday` context.
- [ ] Ensure direct mode validates args and state availability.
- [ ] Ensure direct mode catches/classifies handler errors (EH-01).
- [ ] Keep behavior-compatibility tests for end-day/reflection/sleep hash
  parity between paths.
- [ ] Delete no functionality; keep direct path public if required.

### Acceptance tests

- [ ] Differential test matrix over both paths:
  unknown tool, missing schema args, unavailable tool, bankrupt state,
  reflection phase, round exhaustion, payload too large, handler throw,
  queued/partial success, delayed/missing observation, sleep/end-day.
- [ ] Same valid action yields same state hash/result data on both paths.
- [ ] Same invalid action yields same code/status on both paths.
- [ ] End-day/reflection/sleep parity tests remain green.

---

## B-07 — Unified status/failure semantics (execution-side)

**Status: Confirmed · Severity: High**

- [ ] Use `ToolStatus`/`toolStatusForCode` from the tool-interface todo in
  both paths.
- [ ] Stop counting `QUEUED`/`PARTIAL_FILL` as failures or lock triggers.
- [ ] Wire `classifyFailure` at the day/attempt boundary.
- [ ] Decide no-action policy and encode it in classification/tests.
- [ ] Make `harness_error` visible to the attempt result.

Cross-reference: `01-benchmark-todo.md` B-07 and `02-tool-interface-todo.md`.

---

## EH-01 — Separate agent errors, domain rejections, and harness faults

**Status: Confirmed · Severity: High**

### Verified problem

`classifyToolError` maps all `RangeError`/`TypeError` to `VALIDATION_ERROR`
(`tools/tool-codes.ts:282-291`). The dispatcher catches any error and returns a
normal envelope. A programming bug can therefore be scored as agent behavior.
`invokeDirectTool` has no catch at all.

### Target

- Agent-input errors become `VALIDATION_ERROR`.
- Domain rejections keep `FarmBenchError.code`.
- Harness faults become `harness_error`/`HarnessError`, fail the attempt, and
  are excluded from ranking.

### Checklist

- [ ] Add explicit error classes: `ToolInputError`, `HarnessError` (or
  equivalent) with stable codes.
- [ ] Change boundary parsers/validators to throw `ToolInputError`.
- [ ] Keep `FarmBenchError` for domain rejections.
- [ ] Treat unexpected `TypeError`/`RangeError` from inside a handler as
  harness faults unless explicitly tagged.
- [ ] In dispatcher: return structured envelope for input/domain errors, but
  propagate/record harness faults to the session/attempt.
- [ ] Add try/catch parity to the direct path.
- [ ] Add `harnessError`/`failureClass` to session outcome and transcript.
- [ ] Ensure a harness-failed attempt writes a `harness_error` manifest and is
  excluded.

### Tests

- [ ] Agent sends wrong type → `VALIDATION_ERROR`, run continues.
- [ ] Engine rejects domain action → code preserved, run continues.
- [ ] Handler throws an unexpected `TypeError` → harness error/exclusion.
- [ ] Direct path behaves identically for all three.
- [ ] Harness error cannot be counted as a successful action.

---

## EH-02 — Isolate telemetry and observer failures

**Status: Confirmed · Severity: High**

### Verified problem

Telemetry `begin` is outside the provider try; `finish` is inside it
(`providers/session.ts:553-623`), so a persistence error can be misclassified
as provider failure or escape as harness failure. Observer callbacks are
unguarded.

### Checklist

- [ ] Wrap telemetry begin/finish in best-effort helpers that record evidence
  but never change provider outcome.
- [ ] Wrap observer callbacks; collect errors separately.
- [ ] If evidence persistence is mandatory, fail at attempt end with an
  `evidence_error`/`harness_error`, not as a provider failure.
- [ ] Ensure telemetry/observer errors are visible in the transcript/report.
- [ ] Add fault-injection tests: begin throws, finish throws, observer throws,
  DB locked/full.
- [ ] Do not lose a successful provider response because telemetry failed.

---

## EH-03 / PF-10 — Real cancellation and honest timeout evidence

**Status: Confirmed (conditional) · Severity: High**

### Verified fact

`withProviderTimeout` races the provider promise against a timer/signal. The
adapter passes `request.signal` to that race, not to the underlying SDK call
(`providers/openrouter.ts:108-115`, `providers/ollama.ts:99-103`). Session
passes a controller signal and `onTimeout` abort, but the SDK request is not
observed to receive it.

### Checklist

- [ ] Determine whether each SDK supports an abort signal (`AbortSignal`,
  fetch options, request option). Document the exact capability.
- [ ] If yes, pass the signal into the SDK call and abort on timeout/operator
  cancellation.
- [ ] If no, do not claim cancellation; record `underlyingAborted=false` and
  consider making the request in a killable worker/process or using a
  transport that supports abort.
- [ ] Remove double timeout wrappers or make them share one controller.
- [ ] Record `timeoutMs`, `timedOut`, `operatorAborted`, `underlyingAborted`.
- [ ] Add tests with a fake provider that never resolves and one that resolves
  after abort; verify resource accounting.

---

## EH-04 — Driver day loop must stop on frozen clock/bankruptcy

**Status: Confirmed (conditional) · Severity: Medium/High**

- [ ] Check `bankruptcyReason` at the start of each day and after chores.
- [ ] Measure `clock.ticks` before/after `advanceDriverDay`; if unchanged,
  throw a typed harness/driver error.
- [ ] Do not report days as completed when ticks did not advance.
- [ ] Make chore success use the unified status predicate (B-07).
- [ ] Add a test that bankrupts the farm mid-run and asserts the loop exits
  with a diagnostic and no wasted iterations.

---

## EH-05 — Harness recovery must not abort the season

**Status: Confirmed · Severity: High**

- [ ] Wrap `recordHarnessFailure` recovery in try/catch.
- [ ] Build a minimal manifest from attempt identity even when catalog/run
  creation fails.
- [ ] Record both original and recovery errors.
- [ ] Mark the attempt `harness_error`, excluded, with zero/unknown score.
- [ ] Never let one recovery failure discard already completed outcomes;
  write the manifest incrementally or after each attempt.
- [ ] Add tests for createRun failure and scoreFarmRun failure.

---

## EH-06 / B-15 — Fully failed seasons must still report

**Status: Confirmed · Severity: Medium**

- [ ] Allow `leaderboard: null` in report schema.
- [ ] Build all-attempt audit view independently of ranked board.
- [ ] Catch report build/write errors in CLI.
- [ ] Exit nonzero with structured evidence and manifest path.
- [ ] Test all-provider-failure and all-harness-failure seasons.

---

## EH-07 — Surface context/model-list degradation

**Status: Confirmed · Severity: Medium**

- [ ] Add `degraded`/`error` to context discovery result.
- [ ] Record `contextSource`, `contextTokens`, and fallback reason in the
  attempt manifest.
- [ ] Optionally fail closed when preflight/required context discovery fails.
- [ ] Do not hide auth/server errors behind a 12k fallback.
- [ ] Add tests for auth failure, network failure, empty model list, and
  missing context metadata.

---

## EH-08 — Replace silent physics/CLI catches with evidence

**Status: Confirmed · Severity: Medium**

Locations:

- `engine/compliance.ts:251-253` — skip requirement on due-day error.
- `engine/crop-operations.ts:579-580` — set drift factor 0 on error.
- `engine/spatial/grid-tick.ts:815-816` — return null on nutrient scale error.
- `cli/commands/timeline.ts:42-43` — invalid transcript becomes empty.
- `persistence/run-directory.ts:110-113` — malformed lock returns null.

### Checklist

- [ ] Add a `warnings`/`evidence` channel to run results for recoverable
  fallbacks.
- [ ] For engine physics, prefer typed domain errors over silent coefficient
  changes; if fallback is required, record a warning and reason.
- [ ] For CLI timeline, report the corrupt/unreadable file and fallback source.
- [ ] For malformed locks, report an actionable lock error; provide force
  release.
- [ ] Add tests that each fallback emits its warning/evidence.

---

## EH-09 — Contextual JSON/persistence errors

**Status: Confirmed · Severity: Medium**

- [ ] Add `decodeJsonArtifact` helper with label/cause.
- [ ] Use for run score, snapshots, manifests, archives, result files.
- [ ] Preserve I/O vs parse vs validation distinction.
- [ ] Include path/run ID in every error.
- [ ] Add tests for invalid JSON, truncation, missing file, permission error,
  and schema mismatch.

---

## EH-10 — Atomic score cards and resilient loading

**Status: Confirmed · Severity: High**

- [ ] Use atomic exclusive writer for result records.
- [ ] Collect invalid artifacts instead of failing on first.
- [ ] Fail publication with full list; never silently rank a subset.
- [ ] Define benign-file policy for results directories.
- [ ] Add crash/truncation/conflict tests.

Cross-reference: `03-persistence-provenance-todo.md` EH-10.

---

## EH-11 — Immutable season manifests

**Status: Confirmed · Severity: High**

- [ ] Add exclusive atomic JSON write.
- [ ] Reject different content at existing path; allow identical idempotent
  rewrite.
- [ ] Verify content hashes/seal on read.
- [ ] Link attempts to real archive paths/digests.
- [ ] Add overwrite/tamper tests.

Cross-reference: `03-persistence-provenance-todo.md` B-05/EH-11.

---

## EH-12 — Bounded, type-safe archive handling

**Status: Corrected · Severity: Medium/High**

- [ ] Enforce limits before full materialization/decompression.
- [ ] Reject symlink/hardlink/non-regular entries.
- [ ] Stream import/export.
- [ ] Keep path traversal validation; add link/type tests.
- [ ] Ensure destination is never overwritten and staging is removed.
- [ ] Add decompression-bomb and huge-file tests.

Cross-reference: `03-persistence-provenance-todo.md` PF-08/EH-12.

---

## EH-13 — Transactional batch rollback for all session seams

**Status: Confirmed (latent) · Severity: Medium**

### Verified gap

`invokeBatch` snapshots/restores state, bait, rounds, reflection fields,
failure/lock maps, idempotency, transcript, and store rows. It does not restore
`gridWorld`, `snapshotCache`, or `lastReflectionResolved`.

### Checklist

- [ ] Introduce `snapshotSessionMutable(session)` and
  `restoreSessionMutable(session, snapshot)` covering all mutable seams.
- [ ] Deep-copy/restore `gridWorld` state, or make batch handlers operate on a
  cloned grid world and commit atomically.
- [ ] Restore reflection resolution and snapshot cache.
- [ ] Add a test where a realistic tool mutates spatial/grid state, then a
  later batch call fails; assert state/store/gridWorld all roll back.
- [ ] Add a session-state contract test that a new mutable seam must be
  included in the snapshot helpers.

---

## EH-14 — Logging must not throw into business logic

**Status: Confirmed · Severity: Low/Medium**

- [ ] Validate/log context fields without throwing; drop invalid fields and
  record a fallback.
- [ ] Wrap sink writes; count dropped logs.
- [ ] Ensure logger never changes run outcome.
- [ ] Add tests for invalid day/context, throwing sink, circular context.

---

## EH-15 — Byte-accurate payload limits and bounded IDs

**Status: Confirmed · Severity: Medium**

- [ ] Use `Buffer.byteLength(argsText, 'utf8')` (or TextEncoder) for
  `MAX_ARGS_BYTES`.
- [ ] Report bytes in `PAYLOAD_TOO_LARGE`.
- [ ] Add `MAX_CALL_ID_CHARS`; reject/truncate/hash overlong IDs.
- [ ] Bound prompt/transcript/tool-result payloads at the boundary.
- [ ] Add tests with multi-byte Unicode, huge call IDs, and near-limit args.
- [ ] Ensure limits are applied before expensive parsing/handler work.

---

## EH-16 — Structured provider error classification and retry

**Status: Confirmed · Severity: Medium**

- [ ] Prefer HTTP status/structured code over regex.
- [ ] Keep regex fallback only for unstructured adapters.
- [ ] Preserve status/cause/retry-after in `ProviderError`.
- [ ] Implement retry policy in one place (B-08).
- [ ] Add table tests for 400/401/403/404/408/429/5xx/timeout/context.
- [ ] Do not classify operator aborts as retryable.

---

## EH-17 — Coherent no-action/malformed policy

**Status: Confirmed · Severity: Medium**

- [ ] Parse each provider response into a `ResponseEvidence` record:
  native/text/none, empty/malformed, prompt mismatch, tool count.
- [ ] Classify per day with `classifyFailure`.
- [ ] Decide passivity policy: scored completed vs `no_action_response`
  failure; encode in reports and leaderboard.
- [ ] Do not silently count malformed JSON as a completed action.
- [ ] Add tests for empty text, `{"calls":[]}`, malformed JSON, native calls,
  mixed native+text, prompt mismatch.

---

## Execution/error release gate

- [ ] One execution core; differential tests across paths.
- [ ] Harness faults fail/exclude attempts; agent/domain errors continue.
- [ ] Telemetry/observer failures cannot alter provider outcomes.
- [ ] Timeout evidence states whether the underlying request was cancelled.
- [ ] Bankruptcy/clock-freeze cannot spin a driver.
- [ ] All-failure seasons report cleanly.
- [ ] Silent fallbacks emit evidence.
- [ ] Persistence errors are contextual.
- [ ] Artifact writes are atomic/immutable.
- [ ] Archive handling is bounded/type-safe.
- [ ] Batch rollback restores all mutable seams.
- [ ] Logging is non-throwing.
- [ ] Payload/ID limits are byte-accurate.
- [ ] Provider classification/retry is structured.

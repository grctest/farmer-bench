# Error Handling & Robustness

FarmBench has a thoughtful error taxonomy in `core/errors.ts` and a genuine
attempt to classify failures at boundaries. The remaining problems are mostly
about **where** errors are contained, **what they are allowed to influence**,
and whether an exception is still evidence when it is swallowed.

## EH-01 — Handler/harness exceptions are converted into benign tool errors

**Severity: High**

The dispatcher catches every handler exception and turns it into a normal
`ToolEnvelope`:

```ts
// runner/dispatcher.ts:1206-1231
try {
  result = tool.invoke(...);
} catch (error) {
  const classified = classifyToolError(error);
  const rejected = rejectedToolEnvelope(
    session,
    classified.code,
    {
      tool: name,
      message: classified.message,
      ...(classified.harness ? { harness: true } : {}),
    },
    { chargeRound: countRound },
  );
  return rejected;
}
```

`classifyToolError` maps every `TypeError`/`RangeError` to
`VALIDATION_ERROR` (`tools/tool-codes.ts:282-291`), even when the error is an
engine invariant or a programming bug. Other errors become `HARNESS_ERROR` but
the run continues: the day loop sees a failed tool result, may record an error
code, and eventually scores the run normally.

This is the most serious error-handling issue in the benchmark:

- an engine bug that throws is scored as bad agent behavior;
- a programming `TypeError` may be reclassified as agent validation error;
- retries/attempts continue after evidence of a harness defect;
- the `harness_error` failure class defined in
  `runner/failure-classification.ts` is never produced by the dispatcher path.

The direct path is worse: `invokeDirectTool` calls the handler without a
`try/catch` (`runner/scripted.ts:900+`), so a handler exception aborts the
driver instead of producing a classified result.

**Before:**

```ts
const ok = result.code === 'OK';
if (!ok) {
  session.failureCounts.set(failureKey, count + 1);
}
```

**After:**

```ts
// Distinguish a rejected action from a harness fault.
class ToolInputError extends Error {}
class HarnessError extends Error {}

try {
  return tool.invoke(...);
} catch (error) {
  if (error instanceof ToolInputError) {
    return rejected('VALIDATION_ERROR', ...);
  }
  if (error instanceof FarmBenchError) {
    return rejected(error.code, ...);
  }
  throw new HarnessError(`tool ${name} crashed`, { cause: error });
}
```

At the provider/attempt layer:

```ts
try {
  return await runProviderDay(...);
} catch (error) {
  recordHarnessEvidence(error);
  return failedAttempt('harness_error');
}
```

Harness failures should be excluded from ranking and surfaced in the manifest,
not converted into gameplay outcomes. If the benchmark intentionally wants
resilient runs, count harness errors separately and fail publication gates when
they exceed zero.

## EH-02 — Telemetry and observer failures can change the benchmark outcome

**Severity: High**

`runProviderDay` treats telemetry persistence as part of the provider call:

```ts
// providers/session.ts:553-612
options.telemetry.store.beginInferenceRequest(...);
try {
  const response = await withProviderTimeout(adapter.invoke(...));
  options.telemetry.store.finishInferenceRequest(..., 'completed');
} catch (error) {
  // classified as a provider failure
}
```

If `beginInferenceRequest` throws (database locked, disk full, foreign-key
issue), the error escapes the provider loop or is caught outside the intended
provider error path. If `finishInferenceRequest` throws after a successful
response, the catch block classifies the turn as `provider_failure`, losing the
valid response and misattributing the failure.

Observer callbacks have the same problem: `options.observer?.(...)` is called
inside the provider loop and is not guarded. A throwing metric/logging callback
aborts the day.

**After:**

```ts
function safeTelemetry(effect: () => void, record: (error: unknown) => void) {
  try { effect(); } catch (error) { record(error); }
}

safeTelemetry(
  () => options.telemetry?.store.beginInferenceRequest(...),
  (error) => errors.push({ code: 'TELEMETRY_START_FAILED', error }),
);

// The provider call's success/failure must be determined only by the provider.
const response = await withProviderTimeout(adapter.invoke(...));

safeTelemetry(
  () => options.telemetry?.store.finishInferenceRequest(..., 'completed'),
  (error) => errors.push({ code: 'TELEMETRY_FINISH_FAILED', error }),
);

safeTelemetry(() => options.observer?.(event), () => {});
```

Record telemetry failures as evidence in the transcript, but do not let them
change the model outcome. If persistence is a required publication gate, fail
the run at the *end* with a separate `harness_error`/`evidence_error` class.

## EH-03 — Timeout races do not cancel the underlying request

**Severity: High**

See `performance_concurrency.md` PF-10 for the full mechanism. The error
handling consequence is that a `TIMEOUT` classification does not prove the
provider stopped working. It may continue consuming quota and emit a late
response that is discarded.

Make timeout/cancellation a first-class evidence field:

```ts
interface ProviderTurnEvidence {
  readonly timeoutMs: number;
  readonly timedOut: boolean;
  readonly operatorAborted: boolean;
  readonly underlyingAborted: boolean; // only true if the transport confirms it
}
```

Do not claim "cancelled" unless the adapter can observe completion of the
abort. This matters both for cost accounting and for provider retry decisions.

## EH-04 — `runPhaseLoop` can spin after bankruptcy freezes the clock

**Severity: Medium (High resource waste on failed drivers)**

`runPhaseLoop` checks bankruptcy before chores but not during the day loop:

```ts
// runner/lifecycle-drivers.ts:1098-1106
for (let day = 0; day < days; day += 1) {
  for (const chore of chores) {
    const result = await invoke(chore.name, chore.args);
    if (result.code === 'OK') choresOk += 1;
    else choresRejected += 1;
  }
  const tail = await advanceDriverDay(session, invoke);
  if (tail !== null && tail.code !== 'OK') break;
}
```

`advanceDriverDay` ignores the individual phase results and only inspects
`closeDayIfReflecting` (`runner/phase-controller.ts:104-112`). When bankruptcy
freezes the clock, the three `end_phase` calls can return `BANKRUPT`/budget
rejections without advancing a tick, yet the loop continues for the requested
number of days. The driver reports `days` as if it ran them and consumes CPU/DB
work for no state change.

**After:**

```ts
for (let day = 0; day < days; day += 1) {
  if (bankruptcyReason(session.run.state) !== null) break;

  for (const chore of chores) { ... }

  const before = session.run.state.clock.ticks;
  await advanceDriverDay(session, invoke);
  if (session.run.state.clock.ticks === before) {
    throw new Error('driver day failed to advance the clock');
  }
}
```

Also unify the chore success predicate with the tool status policy
(`OK`/`QUEUED`/`PARTIAL_FILL`). `runPhaseLoop` currently counts any non-OK code
as rejected, while the scripted driver treats `QUEUED` and `PARTIAL_FILL` as
success (`lifecycle-drivers.ts:812`).

## EH-05 — A second harness failure can abort the whole season

**Severity: High**

`orchestrateSeason` catches per-attempt errors and converts them to a manifest
via `recordHarnessFailure`:

```ts
// season/orchestration.ts:249-253
const manifest = 'manifest' in outcome
  ? outcome.manifest
  : await recordHarnessFailure(outcome.attempt, outcome.error, options);
```

`recordHarnessFailure` calls `createRun` and `scoreFarmRun`
(`:139-177`). If the original failure was a catalog/engine initialization
failure, `createRun` fails again inside the recovery path. That exception is
not caught, `orchestrateSeason` rejects, and **all successfully completed
attempts are lost** because no manifest is written.

**After:**

```ts
try {
  return await recordHarnessFailure(...);
} catch (recoveryError) {
  return {
    ...minimalManifest(outcome.attempt),
    failureClass: 'harness_error',
    harnessError: describeError(outcome.error),
    recoveryError: describeError(recoveryError),
    excludedFromRanking: true,
  };
}
```

The recovery manifest should not require a valid catalog or opening score. A
zero/unknown score with an explicit failure class is better evidence than a
crashed season, provided the schema marks it as non-rankable.

## EH-06 — A fully failed season throws instead of reporting

**Severity: Medium**

`buildSeasonReport` calls `buildSeasonLeaderboard(manifests)` unconditionally
(`season/reports.ts:130-139`), and `buildSeasonLeaderboard` throws when every
attempt is excluded (`:90-94`). `runSeasonCli` builds the report outside its
`try` block (`season/cli.ts:140-155`), so a provider outage produces an
uncaught exception. The manifest may exist, but the operator gets no clean
report and the exit behavior depends on the CLI wrapper.

**After:**

```ts
const ranked = manifests.filter((manifest) => !manifest.excludedFromRanking);
const leaderboard = ranked.length === 0 ? null : buildSeasonLeaderboard(ranked);
return buildSeasonReport({ ..., leaderboard });
```

Make the report schema allow an explicit `leaderboard: null` with a
`reason: 'no_ranked_attempts'`. Print the manifest path and failure counts so
the failed season remains auditable.

## EH-07 — Model/context discovery failures silently degrade the session

**Severity: Medium**

`discoverObservationChars` catches every `listModels` error and falls back to
12,000 characters:

```ts
// providers/session.ts:229-253
} catch {
  return {
    maxChars: 12_000,
    source: 'fallback:list-error',
    contextTokens: null,
  };
}
```

The source is recorded, which is good, but the run continues with a tiny
budget and is likely to fail later with `CONTEXT_OVERFLOW`. This hides an
authentication/server problem behind a provider failure on the first day.

**After:**

```ts
try {
  const models = await adapter.listModels?.();
  // ...
} catch (error) {
  if (options.requireContextDiscovery === true) {
    throw new ProviderError(
      'NOT_CONFIGURED',
      adapter.name,
      `model listing failed: ${describeError(error)}`,
      false,
    );
  }
  // Explicitly degraded mode, surfaced in the attempt manifest.
  return { maxChars: 12_000, source: 'fallback:list-error', contextTokens: null, degraded: true };
}
```

The season manifest should record `contextSource` and `contextTokens` per
attempt; it currently records them only in the in-memory manifest, and a
`degraded` flag would make the failure mode visible.

## EH-08 — Silent catches in engine and CLI hide data loss

**Severity: Medium**

Several catches intentionally preserve forward progress but lose evidence:

| Location | Behavior | Risk |
|---|---|---|
| `engine/compliance.ts:251-253` | `catch { continue; }` when computing a due day | Skips an obligation with no notice or diagnostic; could hide a catalog/engine bug. |
| `engine/crop-operations.ts:579-580` | `catch { driftFactor = 0; }` | Silently changes spray physics to "no drift" on any error. |
| `engine/spatial/grid-tick.ts:815-816` | `catch { return null; }` for crop nutrient scale | Hides an unsupported crop/unit instead of surfacing a calibration gap. |
| `cli/commands/timeline.ts:42-43` | invalid transcript file becomes `[]` | Falls back to store data without reporting the corrupt/unreadable file. |
| `persistence/run-directory.ts:110-113` | malformed lock JSON returns `null` | The lock can never be reclaimed; operator must force-unlock. |

These are not all bugs; some are deliberate resilience. The issue is that none
of them records a structured warning or increments an evidence counter. Add a
`warnings` channel to the relevant result/report and log the fallback. For
engine physics, prefer throwing a typed domain error over silently changing a
coefficient.

## EH-09 — Persistence JSON parsing is not consistently contextualized

**Severity: Medium**

`results.ts` wraps JSON parse failures in `SyntaxError` with the path
(`runner/results.ts:1063-1074`), which is good. Other persistence reads are
less careful:

- `readRunScore` does `JSON.parse` without a wrapper
  (`persistence/run-store.ts:451-464`);
- `parseSnapshotRow` and `backfillStateHashes` parse raw state JSON
  (`:953-967`, `:969-991`);
- `readSeasonManifest` parses and throws a generic invalid-manifest error
  (`season/manifests.ts:151-161`);
- `verifyRunArchiveManifest` correctly handles syntax errors and returns
  `false` (`persistence/archive.ts:210-220`), but `readRunArchiveManifest` does
  not.

A corrupt file should identify the artifact and offer recovery evidence, not
surface as an untyped `SyntaxError` or a misleading domain error.

**After:**

```ts
function decodeJsonArtifact(raw: string, label: string): unknown {
  try {
    return JSON.parse(raw);
  } catch (cause) {
    throw new PersistedDataError(
      'INVALID_PERSISTED_DATA',
      `${label} contains invalid JSON`,
      { cause },
    );
  }
}
```

Use it for every persisted artifact and include the path/run ID in the label.
One corrupt result file currently causes `loadRunResultRecords` to throw and
the entire leaderboard command to fail (`runner/results.ts:643-655`). Decide
whether that is fail-closed policy (then emit a structured evidence report) or
quarantine the bad file and continue.

## EH-10 — Result writes are not atomic; a partial file blocks the leaderboard

**Severity: High**

`writeRunResultRecord` writes directly to the final path with `flag: 'wx'`,
not through `writeFileAtomic`:

```ts
// runner/results.ts:591-616
await writeFile(path, JSON.stringify(record, null, 2), {
  encoding: 'utf8',
  flag: 'wx',
});
```

A crash mid-write can leave a truncated JSON file. `loadRunResultRecords` then
throws on that file (`:619-672`), preventing the whole season's leaderboard
from loading. The same function treats any unexpected file in a model directory
as an error, so stray files also block publication.

**After:**

```ts
await writeFileAtomic(path, JSON.stringify(record, null, 2));
// writeFileAtomic: temp + fsync + rename, with exclusive collision check
```

For reads, isolate per-file failures:

```ts
try {
  records.push(await readRunResultFile(path));
} catch (error) {
  invalidArtifacts.push({ path, error }); // fail the gate after scanning
}
```

Then fail publication with a complete list of invalid artifacts instead of an
opaque first error. The leaderboard must never be silently recomputed from a
subset of results, but the error should be actionable.

## EH-11 — Season manifests overwrite finalized evidence

**Severity: High**

`writeSeasonManifest` writes a temporary file with `wx` but renames it over the
final path, which replaces an existing manifest:

```ts
// season/manifests.ts:118-129
await writeFile(temporaryPath, ..., { flag: 'wx' });
await rename(temporaryPath, path);
```

There is no lock, no check for an existing finalized manifest, and no content
comparison. A rerun of the same season can silently replace the publication
artifact. This directly undermines reproducibility and tamper evidence.

**After:**

```ts
await writeFileAtomicExclusive(path, JSON.stringify(bundle, null, 2), {
  onExisting(existing) {
    if (canonicalStringify(existing) !== canonicalStringify(bundle)) {
      throw new Error(`season manifest already exists with different content: ${path}`);
    }
    // identical rerun is idempotent
  },
});
```

## EH-12 — Archive import buffers and decompresses before evidence validation

**Severity: Medium (High for untrusted bundles)**

`importRunBundle` reads the entire bundle into memory and calls
`Bun.Archive.files()` before validating member hashes, so decompression work
happens before any evidence check. `verifyBundledFiles` then validates paths,
sizes, and hashes (`persistence/archive.ts:367-396`), and extraction happens
after that; however, member *types* are not checked before `tar.extract`, and
symlink/hardlink entries are not explicitly rejected. The default total limit
is 8 GiB, which is large enough to be a memory denial-of-service risk for an
untrusted bundle.

**After:**

1. Enforce compressed and uncompressed size limits before decompression.
2. Reject entries that are not regular files; explicitly reject symlinks and
   hardlinks.
3. Validate every path and size against the manifest before extracting.
4. Extract only manifest-listed regular files, using `open` with
   `O_NOFOLLOW`/exclusive semantics.
5. Verify hashes while streaming to the destination, not after.

## EH-13 — Batch rollback does not restore all mutable session state

**Severity: Medium**

`invokeBatch` snapshots state, idempotency, failure counts, reflection fields,
and the transcript, and truncates the store after the checkpoint
(`runner/dispatcher.ts:1350-1417`). It does not restore:

- `session.gridWorld` (tool handlers may mutate spatial state);
- `session.snapshotCache` (identity check makes this usually recoverable);
- `session.lastReflectionResolved` (written during a reflection close);
- any future session-level counters.

In a realism run, a failed batch after a spatial mutation can leave the grid
world ahead of the rolled-back farm state. The next tick can then observe a
different spatial truth than the persisted state, which is exactly the sort of
benchmark divergence the architecture checks try to prevent.

**After:**

```ts
const checkpoint = snapshotSession(session); // deep-copy mutable seams
try {
  // invoke calls...
} catch {
  restoreSession(session, checkpoint); // state, gridWorld, caches, flags
}
```

Prefer making `invokeBatch` transactional at the session abstraction rather
than manually listing fields; new seams are otherwise easy to miss.

## EH-14 — Logging can throw and alter control flow

**Severity: Low**

`createLogger` validates `context.day` and throws `RangeError` for an invalid
value:

```ts
// logging.ts:52-58
if (!Number.isSafeInteger(context.day) || context.day < 0) {
  throw new RangeError('log context day must be a non-negative safe integer');
}
```

Logging is observability, not business logic. A bad context field should be
redacted/dropped with a fallback record, not crash the caller. Similarly,
`writeLine` can throw (broken pipe, full disk) and should not abort a run.

**After:**

```ts
try {
  writeLine(JSON.stringify(entry));
} catch {
  // best-effort: optionally increment a dropped-log counter
}
```

## EH-15 — Payload limits use code units, not bytes; call IDs are unbounded

**Severity: Medium**

`MAX_ARGS_BYTES` is compared to `JSON.stringify(args).length`
(`runner/dispatcher.ts:1016-1030`). `String.length` is UTF-16 code units, not
UTF-8 bytes, so a payload of non-ASCII characters can exceed the cap by up to
about 3×. The error message also reports the wrong unit.

`callId` is accepted as any string from text tool calls
(`providers/session.ts:354-376`) and used directly as a map key. There is no
length cap; a hostile/looping model can grow the idempotency map with large
keys.

**After:**

```ts
const argsBytes = Buffer.byteLength(argsText, 'utf8');
if (argsBytes > MAX_ARGS_BYTES) {
  return rejected('PAYLOAD_TOO_LARGE', { bytes: argsBytes, limit: MAX_ARGS_BYTES });
}

if (callId !== undefined && callId.length > MAX_CALL_ID_CHARS) {
  return rejected('VALIDATION_ERROR', { reason: 'callId too long' });
}
```

Use a hash of `callId` as the map key if the provider format is untrusted.

## EH-16 — Provider classification is regex-based and retry policy is unused

**Severity: Medium**

`classifyProviderError` infers status from a concatenated string using regexes
(`providers/types.ts:97-123`). It can misclassify messages containing words such
as "context" or "abort" independent of the actual HTTP status. `retryable` is
set but never consumed (see `benchmark_improvements.md` B-08).

**After:**

```ts
const status = typeof error === 'object' && error !== null
  ? (error as { status?: number }).status
  : undefined;

if (status === 429) return new ProviderError('RATE_LIMIT', provider, message, true);
if (status === 401 || status === 403) return new ProviderError('AUTH', provider, message, false);
if (status === 408 || status === 504) return new ProviderError('TIMEOUT', provider, message, true);
if (status === 400 && /context/i.test(message)) {
  return new ProviderError('CONTEXT_OVERFLOW', provider, message, false);
}
```

Keep regex fallback for adapters that expose no status, but prefer structured
HTTP data. Then make the retry policy a documented function of
`ProviderError.code` and `Retry-After` when available.

## EH-17 — No-action and malformed responses are not treated as a coherent policy

**Severity: Medium**

A day with no tool calls returns `completed`; malformed JSON increments a
counter but still advances phases; the failure taxonomy defines
`no_action_response` but nothing emits it. An operator cannot tell whether a
model chose to be passive, failed to follow the protocol, or was never asked a
valid question.

**After:**

- Parse each response into a `ResponseEvidence` record.
- Classify per round: `native_calls`, `text_calls`, `empty`, `malformed`,
  `prompt_mismatch`.
- Classify per day using `classifyFailure` with the round evidence.
- Record the classification on the transcript and the attempt manifest.
- State the scoring policy explicitly: passivity is either a valid strategy
  (completed) or a failure (`no_action_response`); it cannot be both.

## Robustness checklist

- [ ] Handler exceptions never silently become successful scoring evidence.
- [ ] Harness errors are distinguishable, recorded, and excluded from ranking.
- [ ] Telemetry/observer errors are contained and never change provider
      outcomes.
- [ ] A timeout record states whether the underlying request was actually
      aborted.
- [ ] Every persisted artifact read has a contextual error and a corruption
      policy.
- [ ] Every artifact write is atomic or explicitly documented as non-atomic.
- [ ] A single corrupt result/manifest cannot block the entire leaderboard.
- [ ] Batch rollback restores all mutable session seams, including spatial
      state.
- [ ] Tool success/failure predicates are consistent across dispatcher,
      direct path, drivers, and telemetry.
- [ ] Payload and identifier limits use bytes and include call IDs.
- [ ] Archive import validates link types and sizes before extraction.
- [ ] Logging never throws into business logic.

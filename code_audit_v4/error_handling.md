# Error Handling and Robustness

This document reviews failure propagation, abort/rollback semantics, silent failures, validation gaps, and edge cases. The codebase has a strong error taxonomy; most findings are about where that taxonomy is bypassed or where evidence is lost.

Severity legend: **High** can lose/corrupt evidence or misclassify a scored attempt; **Medium** hides operational failures or affects a supported configuration; **Low** is consistency/quality.

---

## Error taxonomy: strengths

`core/errors.ts` documents a clear convention:

- `TypeError` — wrong shape/type, programmer error
- `RangeError` — right type, out-of-domain value
- `FarmBenchError` — valid call rejected for domain reasons, with a stable `code`
- `FarmBenchValidationError` / `ToolInputError` — validation at trust boundaries
- `HarnessError` — internal/programming fault that must fail the attempt

`tools/tool-codes.ts:298-312` classifies handler exceptions accordingly. `runner/dispatcher.ts:1265-1301` converts handler faults into structured envelopes, preserving `HARNESS_ERROR` evidence and recording `session.harnessErrors`. Provider errors have a separate taxonomy with retryability (`providers/types.ts:43-77`, `:126-209`). This is good design.

The findings below are places where this good design is not carried through to the attempt/season boundary.

---

## EH-01 — Context overflow is misclassified as a provider failure

**Severity: High**

### Evidence

`buildDayPrompt` computes an overflow flag after one trim pass (`providers/session.ts:411-470`). `runProviderDay` handles overflow by returning a provider failure without calling the provider:

```ts
// providers/session.ts:793-839
if (window.overflow) {
  ...
  transcript.push({
    ...
    errorCode: 'CONTEXT_OVERFLOW',
    ...
  });
  ...
  return result('provider_failure', 'provider_failure');
}
```

`seasonFailureClass` maps `provider_failure` to the `provider_failure` failure class (`season/orchestration.ts:197-210`), and `excludeFromRanking` excludes it (`season/orchestration.ts:866-870`). The provider did nothing wrong; the harness failed to fit the prompt.

### Why it matters

- A model can be marked as having a provider failure because the harness's context estimate, tool schema accounting, or trim policy was insufficient.
- The result is excluded from ranking, potentially hiding a valid attempt.
- The failure is not actionable: an operator cannot distinguish "model endpoint down" from "prompt too large."

### Recommended fix

Add a distinct class and treat it as harness evidence:

```ts
export type FailureClass =
  | 'no_action_response'
  | 'provider_failure'
  | 'interrupted'
  | 'agent_failure'
  | 'round_budget'
  | 'harness_error'
  | 'context_overflow';

export function seasonFailureClass(outcome: DayOutcome, failureClass: string | null): SeasonFailureClass | null {
  if (outcome === 'completed' || outcome === 'bankrupt') return null;
  if (failureClass === 'context_overflow') return 'harness_error';
  ...
}
```

At the day level, record:

- `contextSource` (already present),
- `maxObservationChars`, `maxPromptChars`, `estimatedChars` (already in `PromptWindow`),
- `toolSchemaChars`, `outputReserveChars` (already present),
- `trimmedSections` (already present),
- `overflowReason` (`tool_schema`, `scaffold`, `observation`, `memory`).

Do not return `provider_failure`. Return a dedicated `outcome: 'context_overflow'` or a `harness_error` failure class with an explicit code, and keep the attempt in the audit report as retryable-by-operator rather than a model fault.

Add a hard retry policy: if overflow occurs, try progressively smaller prompt variants before failing the attempt. If all variants overflow, record the smallest attempted prompt and its size.

### Before / after

**Before**

```ts
return result('provider_failure', 'provider_failure');
```

**After**

```ts
return resultWithFailure({
  outcome: 'context_overflow',
  failureClass: 'harness_error',
  evidence: {
    code: 'CONTEXT_OVERFLOW',
    estimatedChars: window.estimatedChars,
    maxPromptChars: window.maxPromptChars,
    trimmedSections: window.trimmedSections ?? [],
    overflowReason: classifyOverflow(window),
  },
});
```

---

## EH-02 — Batch rollback corrupts grid entries after a failed call

**Severity: High (realism_v1)**

### Evidence

`snapshotSessionMutable` uses `structuredClone(session.gridWorld.store)` (`runner/session-snapshot.ts:53`). `GridFieldEntry.dirty` is a `DirtyChunks` class (`engine/spatial/grid.ts:193-261`). `structuredClone` does not preserve prototypes (confirmed with Node: cloned class instance has `Object.prototype` and no methods). `restoreSessionMutable` writes those cloned entries back into the live store (`:86-89`). The next grid tick calls `entry.dirty.mark(...)` or `isDirty(...)` and throws.

The dispatcher catches the `TypeError` as a harness error (`runner/dispatcher.ts:1273-1287`), so the run fails rather than silently continuing with bad grid math. That is better than corruption, but the failure is caused by the rollback mechanism itself, not the agent's failed batch.

### Recommended fix

Do not clone class instances. Use the grid module's snapshot/restore functions or a dedicated clone that reconstructs the class:

```ts
// Option A: module-supported path
const gridSnapshot = snapshotGridWorld(session.gridWorld);

function restoreGridWorld(session: ToolSession, snapshot: GridWorldSnapshot): void {
  session.gridWorld.store.clear();
  for (const record of snapshot.records) {
    restoreFieldGrid(record, record.seed, session.gridWorld);
  }
}

// Option B: explicit clone if the snapshot functions are too heavy
function cloneDirtyChunks(dirty: DirtyChunks): DirtyChunks {
  const clone = new DirtyChunks(dirty.chunks);
  clone.restore(dirty.snapshot());
  return clone;
}
```

Add a regression test that invokes a failing batch in a realism session, then advances a phase and performs a grid-enabled tool read/tick. Assert no `TypeError`, and assert a retry produces the same hash as a clean run.

See also PF-01 for the performance cost of this clone.

---

## EH-03 — Season aborts and crashes lose attempt evidence

**Severity: High**

### Evidence

`orchestrateSeason` returns early from workers when the season signal aborts (`season/orchestration.ts:413-425`), without recording an outcome for the current or remaining attempts. `outcomes` is only appended after `executeAttempt` resolves (`:427-448`). The manifest is written only after all workers finish (`:519-527`).

Consequences:

- A completed attempt may have a SQLite store, result card, and archive on disk but no manifest row if the process stops before the manifest write.
- An aborted attempt that never started remains `declared` in memory and disappears from the final artifact.
- If all workers abort before producing outcomes, `buildSeasonReport` throws because it refuses an empty list (`season/reports.ts:128-130`).
- `resolveSeasonId` uses `attempts[0]` even when `manifests` is empty (`season/orchestration.ts:609-620`), so a manifest write can succeed with zero attempts, which readers later reject as unusable.

### Recommended fix

Record an explicit outcome for every attempt as it transitions:

```ts
type AttemptOutcome =
  | { readonly kind: 'completed'; readonly manifest: AttemptManifest; readonly archivePath?: string }
  | { readonly kind: 'failed'; readonly manifest: AttemptManifest; readonly archivePath?: string }
  | { readonly kind: 'interrupted'; readonly reason: string }
  | { readonly kind: 'not_started'; readonly reason: string };
```

On abort:

```ts
if (seasonAborted()) {
  for (const pending of remainingAttempts) {
    outcomes.push({ kind: 'interrupted', attempt: pending, reason: 'season_aborted' });
  }
  return;
}
```

Before sealing, require every declared attempt to have an outcome. Write the manifest even for a partial season, with `status: 'partial'` and an `archiveSeal` computed over whatever was completed. The report can then explain the missing attempts instead of throwing.

If `dataDir` is undefined, do not fabricate `archivePath = manifest.runId` in `live` (`:495-499`); use `undefined` and record `archiveStatus: 'not_persisted'`. The current code marks those attempts completed with a non-existent path, which is misleading if the in-memory attempts are later passed to `assertSeasonCloseable`.

### Before / after

**Before**

```ts
const worker = async () => {
  while (true) {
    if (seasonAborted()) return; // silently stops
    ...
  }
};
```

**After**

```ts
const worker = async () => {
  while (true) {
    if (seasonAborted()) {
      outcomes.push({
        kind: 'interrupted',
        attempt: ordered[nextIndex - 1] ?? ordered[nextIndex],
        reason: 'season_aborted',
      });
      return;
    }
    ...
  }
};
```

Ensure the final manifest records `interrupted` counts and a reason. Keep completed attempts published; a partial season is still valuable evidence.

---

## EH-04 — Harness-error state is session-lifetime, not attempt/day-scoped

**Severity: Medium**

### Evidence

`ToolSession.harnessErrors` is initialized at session creation (`runner/dispatcher.ts:189-195`, `:283`) and appended to in `invokeToolCore` (`:1273-1287`). It is never cleared on phase/day transitions. `runProviderDay` checks it only at the end of a day:

```ts
// providers/session.ts:1204-1206
if (session.harnessErrors.length > 0) {
  return result('agent_failure', 'harness_error');
}
```

In the normal `executeAttemptInner` loop, any non-completed outcome breaks the attempt (`season/orchestration.ts:843-846`), so stale errors generally do not leak into a second day. However:

- `runProviderDay` can return early for provider failure/interruption/context overflow after a harness error, then a direct caller might call it again on the same session (public API, tests, future retry logic).
- `invokeBatch` restores session state on failure but does not restore/clear `harnessErrors`, so a failed batch can leave evidence that is not paired with the rolled-back state.
- Telemetry sees only the presence of an error, not the count or tool/phase, so an attempt with a single transient harness fault fails the whole day even if a retry would succeed.

### Recommended fix

Track harness errors with context and scope:

```ts
interface HarnessFault {
  readonly tool: string;
  readonly phase: string;
  readonly tick: number;
  readonly error: unknown;
}

interface ToolSession {
  readonly harnessFaults: HarnessFault[];
}
```

At the start of each `runProviderDay`, capture a baseline index. At the end, only faults from that day make the day a harness failure:

```ts
const faultStart = session.harnessFaults.length;
...
const dayFaults = session.harnessFaults.slice(faultStart);
if (dayFaults.length > 0) {
  return resultWithFailure({
    outcome: 'agent_failure',
    failureClass: 'harness_error',
    evidence: { faults: dayFaults },
  });
}
```

If a transient harness fault is recovered (e.g., a thrown handler error that is safely classified and the batch rolls back), record it as a warning rather than failing the attempt. Keep `HARNESS_ERROR` as the result code for the failed tool call; the attempt-level policy can decide whether one recovered fault is fatal.

---

## EH-05 — Cleanup errors are swallowed without evidence

**Severity: Medium**

### Evidence

Best-effort cleanup is intentional in several places, but some of those places are the only record of a primary failure:

```ts
// season/orchestration.ts:983-999
} catch (error) {
  if (opened !== undefined && !closed) {
    try {
      await failManagedRun(...);
    } catch {
      // Preserve the original harness failure; recovery is best-effort.
    }
    try {
      await opened.close();
    } catch {
      // Preserve the original harness failure.
    }
  }
  throw error;
}
```

`failManagedRun` failing means the failed attempt may have no result card or score evidence. `opened.close()` failing may leave a lock or an open SQLite handle. Swallowing both without a warning means the season report cannot distinguish "the attempt failed" from "the attempt failed and its evidence is incomplete."

Other examples:

- `season/orchestration.ts:555-558`: adapter construction failures in preflight are silently ignored (`catch { continue; }`); preflight output omits that model entirely.
- `persistence/run-store.ts:380-389`: close failure is aggregated with the original error, which is good.
- `logging.ts:68-72`: logging failures are swallowed intentionally; acceptable, but operator logs are then absent for that failure.
- `archive.ts:95-107`: `SQLITE_NOTADB` is treated as a fixture; if a real SQLite file is corrupted enough to report that code, it is archived as bytes without a warning.

### Recommended fix

Preserve the original error but attach cleanup failures as structured warnings:

```ts
const cleanupErrors: unknown[] = [];
try {
  await failManagedRun(...);
} catch (cleanupError) {
  cleanupErrors.push(cleanupError);
}
try {
  await opened.close();
} catch (cleanupError) {
  cleanupErrors.push(cleanupError);
}
throw new AggregateError(
  [error, ...cleanupErrors],
  `attempt ${attempt.runId} failed; cleanup errors: ${cleanupErrors.length}`,
);
```

For the season worker, push a `warnings` array into the outcome or manifest. A harness failure manifest already has a `warnings` field; use it for cleanup and evidence gaps.

Do not suppress operational failures in preflight; record `{ modelKey, error }` and report it. Continue with other models unless `--fail-fast`.

---

## EH-06 — Provider discovery has no timeout or cancellation

**Severity: High**

### Evidence

`ProviderAdapter.listModels` and `preflight` take no options (`providers/types.ts:225-231`). OpenRouter's `listModels` awaits the SDK call without a timeout (`providers/openrouter.ts:169-189`); Ollama's `preflight` awaits `this.client.list()` (`providers/ollama.ts:166-182`). `discoverObservationChars` calls `adapter.listModels()` (`providers/session.ts:287-302`) inside a try/catch but cannot bound the wait. `orchestrateSeason` runs preflight before any attempt and has no outer timeout.

A hung endpoint can therefore block the entire season with no manifest and no evidence. This is especially problematic for an unattended long run.

### Recommended fix

Extend the adapter contract with optional cancellation and timeout:

```ts
export interface ProviderAdapter {
  readonly name: string;
  invoke(request: ProviderRequest): Promise<ProviderResponse>;
  listModels?(options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number }): Promise<readonly ProviderModel[]>;
  preflight?(options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number }): Promise<ProviderPreflight>;
}
```

Wrap the calls with `withProviderTimeout` and the season abort signal. On timeout, record a preflight failure and continue other models unless `--fail-fast`. Add a `preflightTimeoutMs` to `OrchestrationOptions` and the season CLI (default e.g. 30s).

### Before / after

**Before**

```ts
const result = await adapter.preflight();
```

**After**

```ts
const result = await withProviderTimeout(adapter.preflight({ signal, timeoutMs }), {
  provider: adapter.name,
  timeoutMs,
  signal,
  onTimeout: () => controller.abort(),
});
```

---

## EH-07 — Provider error redaction does not receive configured secrets

**Severity: Medium**

### Evidence

`classifyProviderError(provider, error)` calls `redactProviderText` with no secrets (`providers/types.ts:131-134`). `redactProviderText` removes known token shapes (`sk-or-`, `sk-ant-`, `ghp_`, `Bearer ...`) but not an arbitrary custom key or a provider-specific header value. `providers/preflight.ts` accepts `secrets` and redacts diagnostics (`:62`, `:218`), but `season/orchestration.ts` and `providers/session.ts` call `classifyProviderError` without passing settings secrets. Error messages can reach:

- transcript `errorCode` (code only, fine),
- `HARNESS_ERROR` envelope `data.message` (`runner/dispatcher.ts:1274-1283`),
- harness failure manifest `harnessError` (`season/orchestration.ts:223-255`),
- logs if a caller logs the classified message.

### Recommended fix

Thread secrets into the classification boundary:

```ts
classifyProviderError(provider: string, error: unknown, secrets: readonly string[] = []): ProviderError {
  const message = redactProviderText(
    error instanceof Error ? error.message : String(error),
    secrets,
  );
  ...
}
```

Store the redacted message in evidence. Pass `settings.openRouterApiKey` (and any future provider keys) from `season/cli.ts`, `providers/session.ts` options, and `discoverObservationChars` callers. Prefer not to persist raw error messages at all when they may contain response bodies; persist `code`, `provider`, and a bounded redacted diagnostic.

### Acceptance test

Throw a provider error whose message contains the configured API key; assert the key never appears in a transcript entry, manifest, report, or log line.

---

## EH-08 — Validation gaps at scoring and publication boundaries

**Severity: Medium**

### Evidence and fixes

1. **Sealed records bypass failure/exclusion consistency checks.** `validateRunResultRecord` detects `schemaVersion: 2` and delegates to `verifySealedRunResultRecord` (`runner/results.ts:391-399`). That function validates the sealed schema and revalidates a v1 view, but omits `excludedFromRanking` and `failureClass` from the v1 view (`:561-575`). A sealed record can carry a failure class and `excludedFromRanking: false` without rejection. Add the same checks used for v1 records (`:417-433`) after sealing.

2. **`validateNavBreakdown` ignores the term-loan subset relation.** It verifies `total` from components but does not check that `termLoanDebt <= debt` or that `debt` includes it (`runner/results.ts:1169-1198`). A malformed card can report inconsistent debt detail without failing. Add:

```ts
if (breakdown.termLoanDebt < 0 || breakdown.termLoanDebt > breakdown.debt) {
  throw new TypeError(`Invalid run result record: ${path}.termLoanDebt is inconsistent`);
}
```

3. **Season manifest shape validation is shallow.** `isSeasonManifestBundle` checks a handful of fields per attempt (`season/manifests.ts:229-250`). The rest of `AttemptManifest` is not validated before `buildSeasonReport` uses it. A malformed manifest can fail later with an unrelated error. Add a schema (TypeBox/Ajv is already available) and validate at read; keep the existing content-hash check.

4. **`readSnapshotStates`/`listSnapshots` accept unvalidated paging.** Negative `offset`/`limit` values are passed directly to SQLite (`persistence/run-store.ts:610-643`). Add `Number.isSafeInteger` and range checks, and document `limit = -1` if that behavior must remain.

5. **`scoreRunAtStop` does not verify opening/terminal clock ordering.** It reads ASC/DESC by row id but does not assert `opening.clock.ticks <= terminal.clock.ticks` or that the opening is tick 0. Add a check; with BI-01's immutable opening table this becomes a simple equality check.

6. **`compareRunResultRecords` omits ranking-relevant fields** (`runner/results.ts:654-665`). Include `runNumber`, `baseSeed`, `excludedFromRanking`, `failureClass`, `provenanceFingerprint`, and `schemaVersion` in change detection, or add a second full comparison function.

---

## EH-09 — CLI error handling is inconsistent

**Severity: Low–Medium**

### Evidence

- `runVerifyRun` rethrows unexpected errors (`cli/commands/verify-run.ts:46-52`), while almost every other command converts them to a message and exit code 1.
- `runRunCommand` creates a logger that always writes to `console.error` (`cli/commands/run.ts:96-103`), ignoring the injected `writeError`; tests and embedders cannot capture logs consistently.
- `runLeaderboard` has a nested try/catch that rethrows non-ENOENT errors (`cli/commands/leaderboard.ts:25-36`), then an outer catch that returns 1. This is functional but makes the control flow hard to follow.
- `cli.ts` catches no errors around command dispatch; an unexpected rejection from a command reaches the top-level `process.exitCode` assignment as an unhandled rejection with a stack trace.

### Recommended fix

Add a single CLI error boundary:

```ts
export async function runCli(...): Promise<number> {
  try {
    return await dispatch(args, writeOutput, writeError, environment);
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'FarmBench command failed.');
    return 1;
  }
}
```

Keep command-level catches where they produce a more specific message. Replace hard-coded `console.error` in loggers with the injected `writeError`. Ensure every command has the same exit-code contract: 0 success, 1 operational failure, 2 usage error.

---

## EH-10 — Verification performs a WAL checkpoint (write) on a supposedly read-only run

**Severity: Medium**

### Evidence

`verifyRunArchive` calls `buildRunArchive` (`persistence/archive.ts:222-229`), which calls `checkpointSqlite` (`:111-119`). `checkpointSqlite` opens the database and executes `PRAGMA wal_checkpoint(TRUNCATE)` (`:89-108`). `verify-run` opens the store read-only (`cli/with-single-run.ts:41-43`) but then calls `verifyRunArchiveManifest`, which eventually performs this write.

On a read-only filesystem or a database opened with restrictive permissions, verification fails for an operational reason rather than a checksum mismatch. On a writable filesystem, verification mutates the run's WAL state, which is surprising for an audit command.

### Recommended fix

Separate archive creation from verification:

```ts
export async function buildRunArchive(
  runDirectory: string,
  runId: string,
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
  options: { readonly checkpointWal?: boolean } = {},
): Promise<RunArchive> {
  if (options.checkpointWal !== false) checkpointSqlite(runDirectory);
  ...
}
```

- `writeRunArchiveManifest` uses `{ checkpointWal: true }`.
- `verifyRunArchive` hashes a consistent copy. If a WAL is present, use SQLite's backup API to a temp file or copy `run.sqlite`, `-wal`, and `-shm` and checkpoint the copy; never write the original.
- Add a test that verifies a read-only DB and a DB with a non-empty WAL.

---

## Edge-case checklist

| Edge case | Current behavior | Recommendation |
|---|---|---|
| Opening snapshot pruned | Scores from oldest remaining snapshot | Fail closed; BI-01 |
| Sleep beyond horizon | Overruns declared days | Clamp and record actual days; BI-02 |
| Abort before first attempt | Empty outcome list; report may throw | Record interrupted/not_started; EH-03 |
| Abort during batch | State/DB rollback; grid class prototype lost | Fix grid snapshot; EH-02 |
| Harness error during batch | Evidence retained, state rolled back | Scope faults per day; EH-04 |
| Context overflow | Provider failure | Classify as harness; EH-01 |
| Provider list hangs | Season stalls | Add timeout/abort; EH-06 |
| Malformed API key in error | Redacted only by pattern | Pass secrets; EH-07 |
| Disk full during score write | Error propagates; lock cleanup may be swallowed | Aggregate + warning; EH-05 |
| Stale lock | Reclaimed only if same host and PID dead | Preserve escape hatch; document |
| Duplicate run result | Exclusive write + canonical comparison | Keep; extend comparison fields |
| Unsealed season manifest | Accepted by default | Require explicit opt-in for publication; BI-11 |
| Negative replay offset | Passed to SQLite | Validate paging; EH-08 |
| 5,000-entry transcript cap | Telemetry undercounts | Maintain counters; PF-09 |
| Zero/NaN provider usage | `splitUsage` normalizes some cases | Normalize + record mismatch; BI-08 |
| Raster snapshot restore | `structuredClone` loses methods | Use module snapshot/restore; EH-02 |

---

## Recommended error-handling invariants

1. **Every scored attempt has one failure classification**, derived from evidence, not from where an exception was thrown.
2. **Harness/interface faults are never reported as model faults.** Context overflow, prompt mismatch caused by transport, and internal tool exceptions have distinct classes.
3. **A failed attempt still leaves evidence.** Cleanup failures are attached as warnings; they never erase the primary error.
4. **Abort is an outcome, not an absence.** Every declared attempt has a final status.
5. **Verification is read-only.** Any command named `verify-*` must not mutate the artifact it verifies.
6. **Secrets are redacted before any diagnostic leaves the process.** Classification functions should require the secret list, not rely on regex patterns alone.
7. **No bare `catch {}` without an evidence path.** Either rethrow, attach a warning, or record telemetry; silence is reserved for logging sinks and temp-file cleanup where the contract is explicit.

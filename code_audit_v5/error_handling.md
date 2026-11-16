# Error Handling & Robustness

> Edge cases, taxonomy, and silent-failure review. Every issue is actionable and keeps existing comments.

---

## 1. Error Taxonomy — What Exists

`core/errors.ts:8` documents the intended convention:

| Throw | Use | Code |
|-------|-----|------|
| `TypeError` | wrong shape / programmer bug | n/a |
| `RangeError` | right type, out-of-domain value | n/a |
| `FarmBenchError` | valid call, farm rejects for domain reason | `ERROR_CODES:13` `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, … |
| `FarmBenchValidationError` | schema/input failure at trust boundary | `VALIDATION_ERROR` |
| `HarnessError` | internal/programming fault, must not be scored | `HARNESS_ERROR` |
| `ProviderError` | external provider failure (`providers/types.ts:44`) | `AUTH`, `RATE_LIMIT`, `TIMEOUT`, … |
| `PersistedDataError` | persisted data tamper/mismatch (`persistence/persisted-json.ts`) | `STATE_HASH_MISMATCH`, `INVALID_PERSISTED_DATA` |

This is well-designed. The problem is adherence.

---

## 2. Findings

### 2.1 Inconsistent throw-kind usage (Medium)

Some domain rejections throw `RangeError`/`TypeError` instead of `FarmBenchError`, which makes `runner/failure-classification.ts:1` and `providers/session.ts:1082` `classifyProviderError` classification asymmetric.

Examples:

* `engine/scoring.ts:417` `RangeError('NAV reconciliation exceeds safe integer cents')` — this is a domain invariant failure; should be `FarmBenchError('VALIDATION_ERROR')` or a typed scoring error so callers can distinguish from programming `RangeError`.
* `engine/spatial/io.ts:83` `RangeError('unsupported grid snapshot version')` — correct as domain check at trust boundary; but `persistence/run-store.ts:1341` `PersistedDataError('STATE_HASH_MISMATCH')` would be more actionable (and is used nearby at `run-store.ts:1342`).
* `engine/rng.ts:535` `RangeError('probability must be finite')` — correct for domain, but `runner/dispatcher.ts:1233` `classifyToolError` maps only `FarmBenchError` codes; a `RangeError` inside a tool becomes `HARNESS_ERROR` spuriously.

**Recommendation:** Add `core/errors.ts` `isDomainError(error)` helper and make `tools/tool-codes.ts:1` `classifyToolError` map `RangeError` that originated at the tool boundary to `VALIDATION_ERROR`, not `HARNESS_ERROR`. Keep `TypeError` for programming bugs.

```ts
// BEFORE — tools/tool-codes.ts (assumed)
export function classifyToolError(error: unknown): { code: string; harness: boolean } {
  if (error instanceof FarmBenchError) return { code: error.code, harness: false };
  return { code: 'HARNESS_ERROR', harness: true };
}

// AFTER — preserve domain RangeError as VALIDATION_ERROR when it came from arg validation
export function classifyToolError(error: unknown): { code: string; harness: boolean; message: string } {
  if (error instanceof FarmBenchError) return { code: error.code, harness: false, message: error.message };
  if (error instanceof RangeError) {
    // Arg validation at trust boundary → VALIDATION_ERROR, not harness
    const msg = error.message.toLowerCase();
    const isArgDomain =
      msg.includes('must be finite') || msg.includes('must be positive') ||
      msg.includes('must be between') || msg.includes('must not be empty');
    if (isArgDomain) return { code: 'VALIDATION_ERROR', harness: false, message: error.message };
  }
  return { code: 'HARNESS_ERROR', harness: true, message: error instanceof Error ? error.message : String(error) };
}
```

This preserves `HarnessError` for true programming faults while not failing a run on a bad agent-provided probability.

### 2.2 `harnessErrors` array is untyped and unbounded (Medium)

`runner/dispatcher.ts:211` `harnessErrors: unknown[]` collects every `catch` at `dispatcher.ts:1234` `classified.harness`. It is checked at `providers/session.ts:1300` `if (session.harnessErrors.length > 0) return result('agent_failure','harness_error')`. Issues:

* Elements are `unknown` (could be `Error`, `string`, or a thrown object).
* No limit — a provider that triggers 1000 harness paths could push 1000 entries.
* Not persisted — only the count/length matters for the outcome; the messages are lost unless `telemetryErrors` captures them (which it doesn’t for harness).

**Recommendation:**

```ts
// BEFORE — dispatcher.ts:211
harnessErrors: unknown[];

// AFTER — keep array, add cap, type, and persistence
interface HarnessFault { readonly at: string; readonly message: string; readonly stack?: string; }
harnessErrors: HarnessFault[]; // cap 32, oldest dropped
function pushHarnessError(session: ToolSession, error: unknown, at: string) {
  if (session.harnessErrors.length >= 32) session.harnessErrors.shift();
  session.harnessErrors.push({
    at,
    message: error instanceof Error ? error.message : String(error),
    ...(error instanceof Error && error.stack ? { stack: error.stack.slice(0, 1024) } : {}),
  });
}
```

Thread `session.harnessErrors` into `ProviderDayResult` → `AttemptManifest.harnessError` as structured array (existing `harnessError?: string` becomes `harnessErrors?: readonly HarnessFault[]` while keeping the string for compat).

### 2.3 Best-effort swallowing is counted but not surfaced (Medium)

`providers/session.ts:732` and `season/orchestration.ts:1207`:

```ts
try { options.telemetry.store.beginInferenceRequest(...) } catch (error) {
  telemetryErrors.push(error instanceof Error ? error.message : String(error));
}
try { options.observer?.(event) } catch (error) {
  observerErrors.push(...);
}
try { opened.store.writeSnapshot(...) } catch { /* preserve original harness failure */ }
```

Counting is correct; swallowing is intentional (“never change provider outcome”). The gap is that `telemetryErrors`/`observerErrors` are not in `AttemptManifest` — operators cannot see that telemetry was degraded.

**Recommendation:** Already noted in `benchmark_improvements.md:3.2` — thread `telemetryErrors`/`observerErrors` into the manifest (new optional arrays) and show in `season/reports.ts`. Do not change the swallow; surface it.

### 2.4 Empty `catch {}` and deprecation paths are silent (Low)

Search for `catch {` shows few hits, but `season/orchestration.ts:1217` `catch { // preserve original harness failure }` intentionally ignores snapshot-write failures during harness recovery. This is defensible but should log via `core/fallback-warnings.ts:1` so at least one run’s `warnings` reflects degraded persistence.

```ts
// BEFORE
} catch {
  // Preserve the original harness failure; snapshot recovery is best-effort.
}

// AFTER
} catch (recoveryError) {
  warnings.push({ code: 'HARNESS_RECOVERY_SNAPSHOT_FAILED', message: String(recoveryError) });
  // Preserve original harness failure as before
}
```

### 2.5 Input validation is duplicated across seams (Medium)

`runner/dispatcher.ts:1042` `argsBytes > MAX_ARGS_BYTES`, `runner/dispatcher.ts:1149` `hasValidArgShape`, `runner/tool-validation.ts:1` `validateToolArgs`, and `tools/registry.ts:121` `validationSchemaFor` all validate tool args. The skip logic in `tool-validation.ts` (`inputSchemaGenerated`) means generated schemas are *not* enforced at runtime while hand-written schemas are — a silent asymmetry that lets malformed args reach handlers for generated tools.

**Recommendation:** Make the contract explicit and testable:

```ts
// tool-validation.ts — document and assert the skip is intentional
export function validateToolArgs(tool: ToolDefinition, args: unknown): ValidationResult {
  // Generated schemas (inputSchemaGenerated === true) use the broad
  // validationInputSchema; strict shape is enforced by the handler.
  // Hand-written schemas are enforced here. This split is intentional
  // per tools/README.md one-system rule — do not unify without updating
  // both registry.ts:121 and this switch.
  if (tool.inputSchemaGenerated === true) return validateWith(tool.validationInputSchema, args);
  return validateWith(tool.inputSchema, args);
}
```

Add a `tools/README.md` or `tool-validation.ts` comment cross-link that `scripts/check-architecture.ts` can verify.

### 2.6 `truncateRunAfter` resets watermarks blindly (Low)

`persistence/run-store.ts:1502` resets `posting_watermark`/`event_watermark` to 0 on every `truncateRunAfter`. If the caller truncated only day-logs but not snapshots, the next commit still rescans all postings. This is safe (idempotent inserts at `run-store.ts:1225`) but wastes work and is not named.

**Recommendation:** Rename and document, or make it conditional:

```ts
// BEFORE
const resetWatermarks = db.prepare('UPDATE run_meta SET posting_watermark = 0, event_watermark = 0 WHERE run_id = ?');

// AFTER
// Rollback may have shrunk ledger/events; 0 forces rescan (idempotent inserts converge).
const resetWatermarksToForceRescan = db.prepare('UPDATE run_meta SET posting_watermark = 0, event_watermark = 0 WHERE run_id = ?');
resetWatermarksToForceRescan.run(runId);
```

### 2.7 `readRetryAfterMs` does not handle `Retry-After` as date correctly under clock skew (Low)

`providers/types.ts:121` `date - Date.now()` can be negative if server clock is ahead; `Math.max(0, ...)` clamps it to 0, which means immediate retry. This is safe but should be documented; optionally add a 1s floor when server-supplied date is used.

---

## 3. Edge Cases & Missing Guards

| Edge | Where | Current | Risk | Fix |
|------|-------|---------|------|-----|
| `seed.length === 0` | `core/rng.ts:505` | Throws `RangeError` | Provider can send empty seed via tool? | Validate at `createRun:47` and `dispatcher.ts:963` `beginInferenceRequest` already checks `requestId.length===0`; add same for `seed` |
| `callId.length > MAX_CALL_ID_CHARS` | `runner/dispatcher.ts:972` | Rejected with `VALIDATION_ERROR` | Correct — keep |
| `args` not JSON-serializable | `runner/dispatcher.ts:1026` | `JSON.stringify` throws, caught as `VALIDATION_ERROR` | Correct — ensure `classifyToolError` does not misclassify as `HARNESS_ERROR` |
| `providerTurn` `requestId` missing | `persistence/run-store.ts:805` | Falls back to `''` | Query correctness with `WHERE request_id=''` | Keep fallback but store `null` instead of `''` if column permits, or assert `requestId !== ''` |
| `listIncompleteInferenceRequests` with 0 rows | `persistence/run-store.ts:862` | Returns `[]` | Correct |
| `MAX_GAMMA_ATTEMPTS = 10_000` exceeded | `core/rng.ts:494` | Throws `RangeError` | Becomes `HARNESS_ERROR` via `classifyToolError`; should be documented as possible harness outcome |
| `MAX_POISSON_MEAN = 700` | `core/rng.ts:74` | Throws `RangeError` | Caller validation should use typed helper, not raw throw |
| `stateHash` missing on legacy row | `persistence/run-store.ts:1335` | Recomputes via `canonicalStringifyCached` | Correct (migration v5 backfill) |
| `grid_snapshot` dirty bits size mismatch | `engine/spatial/io.ts:103` | Throws `RangeError` | Correct — add `PersistedDataError` code path for consistency |
| `institutional` vs `isolated` run provenance | `season/orchestration.ts:813` | `buildAttemptProvenance` takes `runConfig` but never asserts `rulesetId` subset | Add `assertValidRunConfig` guard |

---

## 4. Robustness Improvements (preserve behavior)

### 4.1 Validate `seed` at the run boundary (Low)

```ts
// BEFORE — engine/facade.ts:76 createRun does not check seed.length
export async function createRun(options: CreateRunOptions): Promise<FarmRun> {
  const catalog = options.catalog ?? (await loadCatalogBundle());
  // ...
}

// AFTER — facade.ts:76
export async function createRun(options: CreateRunOptions): Promise<FarmRun> {
  if (options.seed.length === 0) throw new RangeError('seed must not be empty');
  const catalog = options.catalog ?? (await loadCatalogBundle());
  // ...
}
```

### 4.2 Cap `harnessErrors` and type it

See 2.2 above.

### 4.3 Surface swallowing via warnings (no behavior change)

See 2.3 and 2.4 above — thread `telemetryErrors`/`observerErrors` into manifest and push `warnings` on recovery-path catch.

### 4.4 Make `truncateRunAfter` semantics explicit

See 2.6 above — rename variable and add comment; no behavior change.

### 4.5 Add idempotency bounds between commits

See `performance_concurrency.md:3.3` — same fix serves robustness (OOM prevention) and performance.

---

## 5. Checklist

- [ ] Fix `classifyToolError` to map arg-domain `RangeError` → `VALIDATION_ERROR` (2.1).
- [ ] Type and cap `harnessErrors`; thread into `AttemptManifest` (2.2).
- [ ] Thread `telemetryErrors`/`observerErrors` into manifest + reports (2.3).
- [ ] Add `warnings.push` on recovery-path `catch` instead of silent swallow (2.4).
- [ ] Document / assert `tool-validation.ts` skip contract (2.5).
- [ ] Rename `resetWatermarks` to `resetWatermarksToForceRescan` with comment (2.6).
- [ ] Add `seed.length===0` guard at `facade.ts:76` (4.1).
- [ ] Bound `idempotency`/`failureCounts` between commits (4.5).

---

# v5.1 Addendum — Trust Boundaries and Persistence

## 5. Persistence reads bypass typed decoding in two places — Medium

Most reads use `decodeJsonArtifact` and `parsePersisted*`, but:

* `persistence/run-store.ts#listTranscriptEntries` (`:644`) calls raw `JSON.parse(row.tool_calls_json)` at `:666`, so corrupted text throws a bare `SyntaxError` instead of `PersistedDataError`.
* `persistence/run-store.ts#backfillNormalizedRecords` (`:1377`) uses raw `JSON.parse(snapshot.state_json)` at `:1388` and then persists derived rows without validating the state shape.

**Recommendation:** route both through `decodeJsonArtifact`/`parsePersistedState` and wrap failures as `PersistedDataError` with the row id and label. Migrations should fail closed, not trust old JSON.

```ts
// BEFORE — run-store.ts:666
toolCalls: parsePersistedToolCalls(JSON.parse(row.tool_calls_json)),

// AFTER
toolCalls: parsePersistedToolCalls(
  decodeJsonArtifact(row.tool_calls_json, `transcript ${row.id}`),
),
```

## 6. Persisted state is hash-verified but not invariant-verified — Medium

`parseSnapshotRow` recomputes the SHA-256 of the canonical state (`:1339`), which proves the bytes were not edited, but it does not prove the state is domain-valid. A state produced by a buggy engine version, or a hand-built fixture with a valid hash, passes. `assertStateInvariants` is only called from `facade.restoreRun` and tick validation.

**Recommendation:** add `verifyInvariants` to `RunStoreOptions` (default `true` for opening states and `verify-run`, `false` for hot replay) and surface a distinct `PersistedDataError` code (`INVARIANT_VIOLATION`) when it fails. Do not confuse programming `TypeError`s from invariants with data corruption.

## 7. Generic `Error` is still used at persistence/attempt boundaries — Low/Medium

Examples: `persistence/run-store.ts:528` (“already has a persisted score”), `:540` (“no committed snapshots”), `:574` (“run does not exist”), `:791` (“inference request ... already finished”), and `season/orchestration.ts` harness recovery. These are expected operational states, not programmer faults.

**Recommendation:** use `PersistedDataError` for data-state failures and `HarnessError`/`FarmBenchError` for operational rejections with stable codes. This lets CLI `verify-run` and reports classify without string matching.

## 8. Invariants throw `TypeError` for data-domain failures — Medium

`engine/state/invariants.ts` uses `TypeError` for invalid persisted/domain data (e.g., invalid compliance filing at `:99`). That is correct for programmer-built state, but wrong for data read from disk: callers cannot distinguish “engine bug produced bad state” from “store contained bad data”.

**Recommendation:** keep `TypeError` inside pure engine assertions, but wrap invariant failures at the persistence boundary into `PersistedDataError('INVARIANT_VIOLATION', { cause })`. Alternatively, have invariant checks accept a failure factory. Preserve messages for diagnosis.

## 9. Context overflow is classified as a harness fault — Medium

`season/orchestration.ts#seasonFailureClass` (`:250`–`:251`) returns `'harness_error'` for both `harness_error` and `context_overflow`. Context overflow is usually a prompt/window/model property and should be reportable as such, especially when comparing models with different context budgets.

**Recommendation:** add `context_overflow` to `SeasonFailureClass` (or a sub-code on the manifest) while keeping it excluded from ranking. Update `validity/gates.ts#evaluateOutcomes` to accept the new class and still require same-seed replacement only for true harness errors.

## 10. Rollback comments overstate content addressing — Medium

See `code_smells.md:14`. The rollback path relies on sequence IDs remaining unique; if any future path truncates state without truncating ledger rows, the payload-equality guard (`persistence/run-store.ts:1250`) turns a silent divergence into a hard error. That is better than silent corruption, but the invariant is undocumented and untested.

**Recommendation:** add a persistence test that truncates a snapshot after postings, re-runs with different postings at the same ordinal, and asserts the explicit failure (or switch to content-addressed IDs). Update the comments to match the real guarantee.

## 11. `harnessErrors` remains unbounded and untyped — Medium (carried)

First-pass §2.2 stands. Add to it: `providers/session.ts:1300` only checks `.length > 0`, so the array exists solely as a boolean. Cap it, type it, persist a bounded summary, and keep the boolean behavior.

## 12. Tool-call text parsing has unstated edge behavior — Low

`providers/session.ts#parseToolCallsFromText` (`:587`) parses only the first fenced block. If a model emits two blocks, the second is silently ignored; if it emits a JSON object without `calls`, it is treated as one call. This is reasonable but undocumented and untested as a contract.

**Recommendation:** document the rule in the function header and add tests for: multiple fenced blocks, trailing prose, `calls` not an array, scalar entries, and oversized call lists. Consider returning a `parseError` for multiple blocks instead of silently using the first.

## 13. Inference requests are never pruned — Medium (storage)

`provider_turn` is capped (`PROVIDER_TURN_RETENTION`), but `inference_request` rows (`persistence/run-store.ts:147` interface, `:769` insert) are retained forever. Long seasons accumulate one row per request plus retries.

**Recommendation:** bound or archive completed inference requests per run (e.g., keep incomplete + last N completed), and record the retention policy in the manifest. Keep incomplete requests for recovery.

## 14. Provider retry-after parsing assumes sane clocks — Low

`providers/types.ts#readRetryAfterMs` (`:103`) parses dates relative to `Date.now()`. A server clock ahead of the client yields a negative delay that is clamped to zero, causing an immediate retry. This is safe but can amplify rate limits.

**Recommendation:** floor server-date-based delays at a small positive value (e.g., 1s) and record both the raw header and the computed delay in the transcript for diagnosis.

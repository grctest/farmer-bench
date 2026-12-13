# Findings and fixes: dispatcher / phase-budget stress

Ranked by severity. All findings are `source-verified`; runtime not re-probed.

---

## DSF-01 (Medium) - Observability percentages are persisted and validated but never consumed

- **File/symbol:** `src/farmbench/engine/run-config.ts#resolveRunConfig`
  (`:298-302`), `src/farmbench/runner/observability.ts#applyObservability`
  (`:185-275`), `#applyAgentObservability` (`:342-505`),
  `src/farmbench/engine/state/invariants-advanced-systems.ts:425-428`.
- **Why:** `noisePct`, `delayHours`, `missingRecordPct` and `ambiguousAlertPct`
  are stored on `runConfig` and validated, but the transforms take only
  `{level, seed}` and hard-code noise magnitudes, a 20% missing-record keep
  threshold (`>= 0.2`), a 0.5 ambiguity coin flip and an all-or-nothing delayed
  window. A `noisy` run configured at 5% missing records actually drops ~20%,
  and `delayHours` changes nothing. The declared configuration is silently
  ignored.
- **Exact fix:** extend `ObservabilityOptions` with the four values, pass
  `state.runConfig` at the call sites (`providers/prompt.ts:532`,
  `runner/dispatcher-transcript.ts:72, 91`, `runner/play.ts:179`), and use
  `missingRecordPct / 100` as the keep threshold, `ambiguousAlertPct / 100` for
  the ambiguous-alert roll, `noisePct / 100` to scale the per-channel
  magnitudes, and `delayHours` to choose the delayed cutoff.
- **Regression (positive):** at `noisy` with `missingRecordPct: 5`, about 5% of
  paged records are omitted (seeded), not 20%.
- **Regression (negative):** `full` observability returns the observation
  unchanged and the same seed/level still reproduces the same projection.

## DSF-02 (Medium) - Three-strike failure key uses raw args, so alias spelling evades the lock

- **File/symbol:** `src/farmbench/runner/dispatcher.ts:1063-1069` (`failureKey`),
  `:1250-1266` (lock check), `:1612-1620` (count update);
  `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`.
- **Why:** the key hashes the raw argument object. `{field_id:'F1'}` and
  `{fieldId:'F1'}` normalize to the same handler call but hash differently, so
  an agent can alternate spellings and never reach the third-strike
  `LIMIT_REACHED`. Canonical hashing only removes key-insertion-order variance,
  not alias variance.
- **Exact fix:** hash the normalized args instead of the raw ones:
  `const failureKey = \`${name}:${canonicalHash({args: normalizeToolArgKeys(canonicalFailureArgs)})}\``,
  using the same normalizer the handler path uses.
- **Regression (positive):** three identical failing calls spelled
  snake/camel/snake lock on the third.
- **Regression (negative):** two calls with genuinely different arguments keep
  separate strike counts.

## DSF-03 (Low) - A failed batch returns fewer envelopes than calls

- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch`
  (`:1727-1761`).
- **Why:** the loop breaks on the first failure, so `results` has one entry per
  executed call only. Calls after the failure are silently absent from the
  returned array, and a provider matching results to calls by index can
  mis-associate or drop them.
- **Exact fix:** after the loop, append one envelope per unexecuted call with
  `ok: false`, `status: 'rejected'`, a registered code (e.g.
  `PRECONDITION_FAILED`) and `data: { reason: 'NOT_EXECUTED', rolledBack: true, failedIndex }`.
- **Regression (positive):** a 5-call batch failing at index 2 returns 5
  envelopes, the last two marked `NOT_EXECUTED`.
- **Regression (negative):** an all-success batch returns the same envelopes as
  today.

## DSF-04 (Low) - Idempotency is phase-scoped, not callId-scoped

- **File/symbol:** `dispatcher.ts#idempotencyKey` (`:900-919`), clears at
  `:806, 1428, 1577, 1603`.
- **Why:** the digest includes phase/day/year, and the cache is cleared on every
  phase advance. A provider retry that reuses a `callId` with identical args on
  the next day executes the mutation again; only guard-rejection envelopes are
  remembered by raw callId. If `callId` is meant to be an exactly-once token,
  this is a double-post gap; if it is only a within-round dedupe, the doc should
  say so.
- **Exact fix:** decide the contract. For exactly-once, key on
  `callId` alone and store `{argsDigest, result}`; on a reused id with a
  different digest return a `VALIDATION_ERROR` (`callId reused with different
  arguments`) instead of executing.
- **Regression (positive):** replaying `sell_spot` with the same callId on day
  N+1 returns the day-N result and does not move cash twice.
- **Regression (negative):** distinct callIds on the same day still execute
  independently.

## DSF-05 (Low) - Delayed observability leaves stale counts after filtering

- **File/symbol:** `src/farmbench/runner/observability.ts#applyObservability`
  (`:213-239`).
- **Why:** the delayed branch filters `notices`, empties
  `activity.postings`/`activity.events` and filters `alerts`, but never updates
  `noticeCount` (the missing branch does update counts at `:250-265`). A
  consumer that trusts the count over the array sees more notices than are
  present.
- **Exact fix:** recompute `noticeCount: notices.length` and any activity
  counts after filtering, mirroring the missing branch.
- **Regression (positive):** delayed report satisfies
  `noticeCount === notices.length`.
- **Regression (negative):** earlier-day notices remain complete.

## DSF-06 (Low) - Night `PHASE_NOT_ALLOWED` gate precedes the bankruptcy gate

- **File/symbol:** `dispatcher.ts:1164-1184` vs `:1207-1217`;
  `invoke-guards.ts:1-10`.
- **Why:** the documented precedence is `BANKRUPT` before `PHASE_NOT_ALLOWED`,
  but when a bankrupt run is frozen at the night phase a mutation is rejected as
  `PHASE_NOT_ALLOWED` before bankruptcy is checked. The agent gets a retry-shaped
  code instead of the terminal reason.
- **Exact fix:** move the bankruptcy block above the night non-interactive gate
  (or short-circuit the night gate when `bankruptcyReason(state) !== null`).
- **Regression (positive):** a bankrupt night state returns `BANKRUPT` with the
  terminal reason.
- **Regression (negative):** a healthy night state still returns
  `PHASE_NOT_ALLOWED`, and `get_*` reads still work on a bankrupt run.

## DSF-07 (Info) - Phase-lock telemetry sorts with `localeCompare`

- **File/symbol:** `dispatcher.ts:618`.
- **Why:** ordering depends on locale, unlike the project's canonical
  `compareCodeUnits` ordering. Telemetry is not hashed, so this is cosmetic.
- **Exact fix:** `phaseLocks.sort((l, r) => compareCodeUnits(l.tool, r.tool))`.
- **Regression (positive):** lock order is identical under different `LANG`.
- **Regression (negative):** the set of locks is unchanged.

## DSF-08 (Low) - `replay --resume --until-day` is year-ambiguous and unbounded

- **File/symbol:** `src/farmbench/cli/commands/replay.ts` (`:196-202, 234-240`).
- **Why:** `untilDay` is validated only as a positive integer and matched against
  `clock.day` (day-of-year). In a multi-year run it selects the latest year's
  day <= N instead of a unique date, and values > 365 silently select the latest
  snapshot.
- **Exact fix:** accept `--until-day` in 1..365 (error otherwise) and either
  document day-of-year semantics or add `--until-year`/absolute-day matching on
  `clock.yearIndex * 365 + clock.day`.
- **Regression (positive):** `--until-day 100` in year 2 resolves to year 2
  day 100 deterministically, and `--until-day 400` exits 2.
- **Regression (negative):** single-year replay behaviour is unchanged.

## DSF-09 (Info) - Dry run clones state and args but shares the invocation context

- **File/symbol:** `src/farmbench/tools/dry-run.ts#invokeDryRun` (`:27-57`),
  `dispatcher.ts:1458-1474` (`toolContext`).
- **Why:** the preview clones state and args, but passes the same `context`
  holding `gridWorld`, `rollupCache` and the live `db`/`runId`. A handler that
  writes through the context (grid store, cache) would leak the preview into
  live state despite the clone.
- **Exact fix:** hand previews a frozen/read-only context (or clone the grid
  world and cache for the preview) and assert no context mutation after the
  handler returns.
- **Regression (positive):** a dry-run of a grid-writing tool leaves
  `gridLiveChecksum` unchanged.
- **Regression (negative):** normal invocations keep the live context.

## DSF-10 (Low) - Rolled-back successful calls are relabelled `VALIDATION_ERROR`

- **File/symbol:** `dispatcher.ts:1802-1814`.
- **Why:** every call before the failed index is returned with
  `ok:false, status:'rejected', code:'VALIDATION_ERROR'` and
  `data.reason:'ROLLED_BACK'`, even if it succeeded and was rolled back. The
  truth (rolled back) is in `data`, but the code misattributes the cause.
- **Exact fix:** keep the original `code`/`status` and add
  `rolledBack: true, failedIndex` to `data`, or introduce a registered
  `ROLLED_BACK` code mapped to `rejected`.
- **Regression (positive):** a successful first call in a failed batch reports
  its own code plus `rolledBack: true`.
- **Regression (negative):** the failing call keeps its original rejection code.

---

## Summary

| ID | Severity | Area | Status |
| --- | --- | --- | --- |
| DSF-01 | Medium | Observability config ignored | Open |
| DSF-02 | Medium | Strike-key alias bypass | Open |
| DSF-03 | Low | Batch result truncation | Open |
| DSF-04 | Low | Phase-scoped idempotency | Open (contract decision) |
| DSF-05 | Low | Delayed counts stale | Open |
| DSF-06 | Low | Guard precedence | Open |
| DSF-07 | Info | Locale sort | Open |
| DSF-08 | Low | Replay until-day | Open |
| DSF-09 | Info | Dry-run context share | Open |
| DSF-10 | Low | Rolled-back code label | Open |

Counts: Medium 2, Low 6, Info 2, High 0. Runtime not re-probed.

# Batches

**Verdict: PARTIAL.** `invokeBatch` is transactional with full session rollback and guard codes, but failed attempts are erased from operator telemetry.

### Intent (docs)

`lat.md/tools.md#Dispatcher sessions`: "`invokeBatch` runs multi-call rounds transactionally with rollback." Prompt §3.4: "`invokeBatch` is transactional with rollback on failure; telemetry records attempts." `lat.md/runner-internals.md#Session snapshots and perturbation`: "Batch rollback snapshots every mutable seam." `lat.md/error-model.md#Tool result codes`: the batch guard returns `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` instead of throwing.

### Reality (source)

- `src/farmbench/runner/dispatcher.ts:1296-1309` — >`MAX_TOOL_CALLS_PER_ROUND` (12) → single `BATCH_TOO_LARGE` envelope, `chargeRound:false`. `:1310-1324` — `end_phase`/`end_day` not last → `PHASE_ADVANCEMENT_NOT_FINAL`.
- `src/farmbench/runner/dispatcher.ts:1325-1358` — `snapshotSessionMutable`, per-call `invokeToolInternal(..., countRound=false)`, on `!result.ok` → `restoreSessionMutable`, charge one round if uncached, `break`.
- `src/farmbench/runner/dispatcher.ts:1359-1387` — all-ok batch charges one round (unless phase advanced), closes phase at limit, caches envelopes only when every result is ok.
- `src/farmbench/runner/session-snapshot.ts:11-35,65-99,101-149` — snapshots `run`, all round counters, `failureCounts`, `lockedCalls`, `idempotency`, `transcriptLength`, grid store, and DB checkpoint; `restoreSessionMutable` truncates `session.transcript.length` back to `transcriptLength` (`:125`) and truncates persisted rows via `truncateRunAfter` (`:140-148`).
- `src/farmbench/runner/dispatcher.ts:451-479` — `sessionOperatorTelemetry` derives `toolCallCounts` and `errorCodeCounts` **only** from `session.transcript`.
- `src/farmbench/tools/tool-codes.ts:65-80` — `BATCH_TOO_LARGE`, `PHASE_ADVANCEMENT_NOT_FINAL` in `BOUNDARY_RESULT_CODES`.
- `src/farmbench/runner/session-commit.ts:61-94` — committed transcript slice written on phase commit.

### Observed (seed 1, probe2)

**Failing batch** `[update_memory(B1), this_tool_does_not_exist(B2), update_memory(B3)]`:
- codes `[OK, UNKNOWN_TOOL]` (loop breaks at failure; third call never runs).
- `beforeHash === afterHash === e218760234e37124fc86254ba96f3943664690951a73ac068e85f9d6155838ac` — state fully rolled back.
- `plansMemory` and `notesMemory` unchanged; `roundsUsed:2` (1 prior read + 1 charged for the failed batch).
- **Telemetry after rollback**: `toolCallCounts {get_observation:1}`, `errorCodeCounts {}`, `transcriptLength:1`. The `UNKNOWN_TOOL` attempt and both memory calls left **no telemetry trace**.

**All-good batch** `[update_memory(g1), update_memory(g2)]`:
- codes `[OK, OK]`; hash `e2187602… → 33bfc1d9…`; `roundsUsed:1` for the whole batch; `transcriptLength:2`, `toolCallCounts.update_memory:2`.

**Guards**: 13 calls → `BATCH_TOO_LARGE`, `{received:13, limit:12}`; `[end_phase, get_observation]` → `PHASE_ADVANCEMENT_NOT_FINAL`, `{index:0, name:'end_phase'}`. Both `status:'rejected'`, `chargeRound:false`.

### Cross-relevance

- `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md:123-126` F16: "`invokeBatch` rollback (`:1229-1242`) only triggers on `!result.ok`" — still true, but the cited line numbers are stale (current `:1344`).
- `agent-readiness-v2/identity-preserved-contract-grain-farmer/stage-1-orientation.md:26` recommends `invokeBatch` for reads; safe batching works.
- No v2 folder records the telemetry-erasure gap; this audit's F-02 is new relative to those audits.

### Assessment

**Partial.** Rollback is exact (state, counters, idempotency, grid, DB watermark), and guard codes are non-throwing/retriable as designed. The violation is the second half of prompt §3.4: because telemetry is derived from the rolled-back transcript, failed attempts are invisible to `sessionOperatorTelemetry`. See finding F-02.

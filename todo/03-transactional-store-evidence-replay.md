# 03 — Transactional store, persisted transcript & evidence-sealed replay

Sources: BENCH-6, BENCH-7 · coordinates with PERF-3, PERF-5 (fidelity side; speed side lives in task 10).

## Goal

Make runs reproducible from persistence alone: phase commit + transcript slice + snapshot land
atomically; batches are atomic or rejected; replay shows agency (tool calls), not just physics.

## Background (as-is)

- `persistence/run-store.ts:103-187,377-427` — no transcript table; `commitPhase` persists day-log +
  full snapshot only. `ToolSession.transcript` (`runner/dispatcher.ts:126`) lives in memory;
  `recordTranscriptEntry` (`:751-757`) never writes to DB.
- `runner/replay-cursor.ts:42-63,126-155` — frames rebuilt from phase-commit snapshots; `diffFrames`
  diffs only cash-delta + added/removed posting/event/notice IDs (quantity/value edits, NAV drift,
  work-order progress, clock corrections invisible). Timeline tie-breaks shared-tick entries by
  lexicographic `id`, not causal order.
- `runner/dispatcher.ts:1010-1100` — `invokeBatch` rollback restores in-memory vars but does not
  truncate `session.transcript` (`:706-713` appends pre-failure), undo mid-batch `commitPhase` SQLite
  writes (`:449-461`), and re-charges a round (`:1068-1070`) for a failed batch.

## End state

1. New `transcript_entry(run_id, tick, phase, round, seq, toolCalls, errorCode)` table + migration;
   `commitPhase(..., transcriptSlice)` writes day-log + snapshot + transcript slice in one SQLite txn.
2. `invokeBatch` is transactional or rejected: either wrap body in a store transaction (rollback on
   first non-OK, truncate transcript to snapshot length), or throw on phase-advancing calls inside batches.
   Failed batches leave DB and memory in agreement; no phantom phases in `readSnapshotStates`-based scoring.
3. Replay cursor frames keyed by `(tick, seq)` with NAV + lot quantity/value + work-order status deltas
   (not just cash/ID sets); `buildFullReplayTimeline` uses causal `(tick, seq)` ordering. Transcript rounds
   preserved so audits can attribute NAV moves to tool calls.
4. Retention story documented: ring/cap policy for transcript/notices/day-log vs spill-to-SQLite
   (the eviction implementation may land in task 10, but the policy and schema support land here).

## Step plan

1. Add migration + `transcript_entry` writers/readers; extend `commitPhase` signature (keep overload
   during migration). Failing test: advance with transcript, reopen store fresh, assert transcript survives.
2. Make `advanceSessionPhase` pass the transcript slice; verify `openReplayCursor` on a reopened store
   (no in-memory session) reproduces frames + transcript.
3. Harden `invokeBatch`: snapshot `{ transcript.length, store txn }`; on first non-OK, rollback + truncate;
   add tests for (a) failing batch leaves DB unchanged, (b) phase-advancing call in batch throws or is isolated.
4. Extend `diffFrames` with `navDelta`, lot deltas, work-order deltas; key frames by `(tick, seq)`;
   fix timeline ordering to causal sequence. Add replay tests asserting attribution (NAV move ↔ tool call).
5. Document retention policy + snapshot cadence (phase day-log vs Night full snapshot stays as-is here;
   cadence tuning is task 10 with equivalence proof).

## Acceptance criteria

- [ ] Fresh-process replay (DB only, no memory) reproduces frames + transcript + scores.
- [ ] Failing `invokeBatch` leaves DB and memory in agreement (no phantom phases; transcript truncated).
- [ ] `diffFrames` surfaces NAV/lot/work-order deltas; timeline ordering is causal `(tick, seq)`.
- [ ] Migration is backward-compatible or versioned (old stores either migrate or fail with clear error).
- [ ] `bun run check` + `bun test` green.

## Fidelity guardrails

- More evidence, never less: this task increases persisted bytes per tick by design. Do not "fix"
  the growth by dropping snapshots/transcript here — caps and streaming cursors belong to task 10
  and must prove replay-equivalence.
- Security stays parked (`deferred/security.md`): no new path handling or bundle-format changes;
  `transcriptPath`/`archivePath` handling byte-identical.

## Risks / notes

- DB schema change + golden updates: coordinate trailer with tasks 01–02.
- Concurrent writer behavior unchanged here (lock work, if any, is task 10 or a future security pass).

# 07 — Replay

**Stage question:** stop and replay a seeded season from the persisted record; do rasters and final stateHash match the uninterrupted run?

**Outcome: pass on short fixed-seed horizons; no 365-day replay was executed.** A persisted intra-day grid record restores to a live checksum identical to the uninterrupted session, and a resumed session matches the uninterrupted run's state hash and grid checksum over the phases exercised. A year-long replay remains unverified here (see `verification.md`).

## Evidence

### Probe 04 — persisted replay vs uninterrupted (`runtime-probed`)

Command: `bun /tmp/probe-field-delta.ts` (seed 1, 8 `end_phase` calls with reflection handled, then `restoreGridSnapshotsForReplay` and a fresh session restored from `readLatestGridSnapshots`).

```
REPLAY  {"checksum":"c0730ab2","liveChecksumBefore":"c0730ab2","match":true,
         "restored":["F-001"],"deltaStats":{"F-001":{"layers":18,"chunks":0,"cells":0}}}
RESUME  {"stateHashMatch":true,"checksumMatch":true}
RESUME_AFTER4 {"stateHashMatch":false,"checksumMatch":true,"ticks":4}
```

- `restoreGridSnapshotsForReplay` reproduces the live grid checksum (`c0730ab2`) exactly from the persisted record.
- A fresh session created with `{ gridSnapshots: readLatestGridSnapshots(...) }` matches the uninterrupted run's `stateHash` and grid checksum at restore.
- `RESUME_AFTER4.ticks: 4` is a probe artifact (the resume state came from the latest *commit*, which was 4 phases ahead of the session after the reflection-skip); the checksum comparison was still `true`. Re-run at matched ticks is the unit test below.

### Probe 02 — mid-day replay with full deltas (`runtime-probed`)

Command: `bun /tmp/probe-delta2.ts` at tick 1 (all 936 chunks dirty):

```
REPLAY_TICK1 {"checksum":"b657016d","live":"b657016d","match":true,
              "deltaStats":{"F-001":{"layers":18,"chunks":936,"cells":2912400}}}
```

replayed state matched the live session after the delta overlay, so the non-empty delta path is exercised and correct.

### Source / existing test evidence (`source-verified`)

- `tests/unit/engine/grid-tick-wiring.test.ts` → `mid-season persisted replay equals uninterrupted season` passes (27.6 s) on this tree: it commits 8 phases, restores a session from `readLatestGridSnapshots`, advances both sessions 8 more phases and compares `stateHash` and `gridLiveChecksum`.
- `src/farmbench/cli/commands/replay.ts` exposes `replay --resume` and `replay --probe`, both restoring with `readLatestGridSnapshots` → `createSession` (base rasters only), and a `run_replay` report that runs `restoreGridSnapshotsForReplay` and compares `gridReplay.checksum` with `resumedChecksum` (`resumedMatches`).

## Works / broken / fix

- **Works:** replay after a persisted snapshot matches rasters and checksum on the exercised horizons; both the full-dirty (tick 1) and empty-dirty (Night) records restore correctly; the CLI replays from the newest persisted snapshot.
- **Broken (F-01):** `replay --resume` restores through `createSession`, which never decodes the deltas; the delta overlay only runs in the report path.
- **Not proven:** a full 365-day uninterrupted-vs-replay comparison (no live year run; see `08-evidence-settlement.md`).
- **Fix:** unify the restore path (F-01) and run a year-scale replay check on the seed-1 reference seed once feasible.


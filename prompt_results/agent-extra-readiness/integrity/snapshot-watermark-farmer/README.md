# Prompt: The snapshot watermark farmer

Audit of the append-cursor / replay lens for
`prompts/extra-prompts/integrity/07-snapshot-watermark-farmer.md`, re-derived on
2026-12-29 against the current `src/`, `lat.md/` tree and a fixed-seed `--seed 1`
dispatcher probe.

## Overall verdict

**Ready — every originally flagged defect is now implemented and verified.**
(Original audit verdict: *Partially ready*; the evidence below is the pre-fix
audit record, and the fixes are recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)
and [verification.md](verification.md).)

- **Now passing (fixed on 2026-12-31):** the append cursor is observable through
  the read-only `get_commit_cursor` tool (and `get_commit_integrity`); rollback
  prunes ledger/event rows that are not part of the checkpoint state, so the
  normalized table matches the restored cursor (probe orphan rows went 7 → 0);
  `snapshotMode: 'nightly'` still advances the cursor on every commit; replay is
  exposed through read-only `get_replay_frame`; `writeWatermarks` fails loudly on
  a missing `run_meta` row; `checkpointRun` captures the append cursor; and
  `restoreSessionMutable` has a live caller (`invokeBatch`).
- **Still passing:** every successful phase commit in `snapshotMode: 'phase'`
  advances the append cursor exactly once, atomically inside the same SQLite
  transaction that appends ledger/event rows and writes the snapshot; replays
  from committed snapshots are hash-verified and duplicate-free; commit retries
  neither duplicate snapshots nor double-advance the cursor.
- **Limitations:** a full 365-day dispatcher year was not executed (simulator
  cost); year-scale evidence remains source-level plus the seed-1 probe.

Original pre-fix audit summary (kept for provenance):

- **What passed:** every successful phase commit in `snapshotMode: 'phase'`
  advances the append cursor exactly once, atomically inside the same SQLite
  transaction that appends ledger/event rows and writes the snapshot; replays
  from committed snapshots are hash-verified and duplicate-free; commit retries
  neither duplicate snapshots nor double-advance the cursor.
- **What originally failed:** cursor was operator-internal and not
  agent-observable; `readWatermarksOrNull` had zero production callers; rollback
  left orphan ledger rows; replay ignored the cursor; nightly mode batched cursor
  updates; rollback was not reachable from the public tool surface. All are now
  resolved as described in findings-and-fixes.md.

## Evidence summary

Pre-fix audit results (kept for provenance; see the Implementation status
section in findings-and-fixes.md and the final verification.md for the
post-fix results).

| Check | Result | Evidence class |
|---|---|---|
| Cursor advances exactly once per phase commit | Pass — 16/16 probe commits matched state counts | `runtime-probed` |
| Cursor write is atomic with append | Pass — single transaction (`commitPhaseImpl`) | `source-verified` + `runtime-probed` |
| Commit retry does not double-advance | Pass — snapshot + cursor unchanged | `runtime-probed` |
| Replay is duplicate-free and lossless | Pass — 17 frames, 0 duplicate ticks, 0 repeated diff adds | `runtime-probed` |
| `parseSnapshotRow` verifies hashes on read | Pass | `source-verified` |
| Cursor observable through public tool surface | Fail — no tool, no observation field | `runtime-probed` |
| `readWatermarks` returns the cursor to a live consumer | Fail — zero production readers | `source-verified` |
| Rollback + rescan leaves no rows past the cursor | Fail — 7 orphan ledger rows retained | `runtime-probed` |
| Nightly mode advances cursor once per commit | Fail — batches at night snapshot only | `runtime-probed` |
| Full 365-day dispatcher year | Not run — bounded by simulator cost | limitation |

## Report contents

- [verification.md](verification.md) — probe, commands, evidence classes, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md) — is the cursor visible before a commit?
- [02-watermark-read.md](02-watermark-read.md) — `readWatermarks` and its live callers
- [03-commit-phase.md](03-commit-phase.md) — `commitSessionPhase` and per-commit advancement
- [04-watermark-write.md](04-watermark-write.md) — atomicity of `writeWatermarks`
- [05-row-parsing.md](05-row-parsing.md) — `parseSnapshotRow` and replay bounds
- [06-rollback-probe.md](06-rollback-probe.md) — rollback and rescan behavior
- [07-replay-probe.md](07-replay-probe.md) — full-replay exactness
- [08-evidence-settlement.md](08-evidence-settlement.md) — seed-1 discovery vs year-scale limits

Probe artifacts:

- `probes/probe-watermark.seed1.ts`
- `probes/probe-watermark.seed1.out`

## Method

- Evidence classes used: `source-verified` (symbol and live-caller chain read in
  the current tree), `runtime-probed` (fixed-seed `1` dispatcher/storage probe),
  `committed-artifact` (shipped seed-1 reference JSON).
- Probe command:
  `bun prompt_results/agent-extra-readiness/integrity/snapshot-watermark-farmer/probes/probe-watermark.seed1.ts`
- A full 365-day dispatcher year was not executed (the simulator costs 10 s+ per
  simulated day here). Year-scale evidence is limited to source verification and
  the committed seed-1 reference artifacts.


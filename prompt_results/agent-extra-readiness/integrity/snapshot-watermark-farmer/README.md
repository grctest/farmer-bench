# Prompt: The snapshot watermark farmer

Audit of the append-cursor / replay lens for
`prompts/extra-prompts/integrity/07-snapshot-watermark-farmer.md`, re-derived on
2026-12-29 against the current `src/`, `lat.md/` tree and a fixed-seed `--seed 1`
dispatcher probe.

## Overall verdict

**Partially ready — exact-once cursor advancement holds on the live phase-mode
dispatcher path, but the cursor is operator-internal, is not agent-observable,
and rollback leaves orphan append rows beyond the restored cursor.**

- **What passes:** every successful phase commit in `snapshotMode: 'phase'`
  advances the append cursor exactly once, atomically inside the same SQLite
  transaction that appends ledger/event rows and writes the snapshot; replays
  from committed snapshots are hash-verified and duplicate-free; commit retries
  neither duplicate snapshots nor double-advance the cursor.
- **What fails:** the append cursor is never exposed to the agent (no tool, no
  observation field, and `SessionPersistence` cannot read it); the only
  not-zero-safe reader (`readWatermarksOrNull`) is wired to
  `RunStore.readAppendWatermarks`, which has **zero production callers**; after a
  rollback + rescan the normalized ledger table retains rows past the restored
  cursor (`readLedgerEvidence` returned 47 rows against a 40-row cursor in the
  probe); replay never consults the cursor at all; and `snapshotMode: 'nightly'`
  advances the cursor once per night checkpoint, not once per commit.
- **Reachability:** there is no public tool to read the cursor, no public tool to
  replay, and no public tool or CLI to roll back. Those three stages of the
  operational loop are reachable only through the store API / CLI / tests.

## Evidence summary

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


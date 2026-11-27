# Snapshot-watermark farmer — readiness audit index

Scope: one narrow systems lens — **do append cursors advance exactly once per commit, and can replay skip or duplicate rows?** The audit adopts an AI agent running a fixed `--seed 1` season through the public tool surface: it observes state, commits each session phase, reads back the append stream through the replay cursor, and forces rollback/rescan scenarios. It does not audit broad profitability, enterprise tech trees, or the farmer's home life / succession (out of scope). Suspect seam tested: rollback or replay rescan may drop/double records, so cursor advance may not be atomic or may be advisory-only.

## Probe setup

All observed values below are from actual runs; no report value was hand-authored. `bun` 1.4.4 was invoked as `/workspace/.tools/bun` (the default `bun` in PATH is broken). The requested `/tmp/opencode` data dir was **100% full (200M tmpfs)** from concurrent processes, so probes used a unique dir `/var/tmp/opencode-probe/data*` on the 929G-free overlay; this is noted rather than edited away. No live model provider was invoked. The tree was read live; a first `bun run farmbench run --seed 1` aborted with `SIGABRT` while another probe held the same data dir, and re-running with a fresh unique dir succeeded — no `src/` file was edited.

Working-bun and environment verification:

| Probe | Command | Observed |
|---|---|---|
| bun + smoke | `export PATH="/workspace/.tools:$PATH"; bun --version; bun run farmbench smoke --seed 1` | `1.4.4`; `smoke_completed`, `phasesAdvanced:4`, final clock day 2 / morning, stateHash `e4f7b0d0af96…` |

Probes actually executed (scripts in `/var/tmp/opencode-probe/`, JSON outputs beside them):

| Probe | Command | Observed result |
|---|---|---|
| Orientation / commit / replay / retry | `bun /var/tmp/opencode-probe/probe-core.ts` | observation has 33 keys, **no** watermark/cursor field; 0 of 408 tools are watermark/replay tools; 8 phase commits advanced posting watermark 1→9 in lockstep with `postings.length`; replay ticks `[0,1,2,3,4,4,5,6]`, duplicate tick `4`, `seekCursor(4)` landed on the last of two frames; identical `parseSnapshotRow` tamper → `STATE_HASH_MISMATCH`; two identical `commitPhase` calls → snapshots 1→2→3, day logs 0→1→2, both timeline ids `day-log:0:1:morning:1` |
| Rollback / rescan / inert tables | `bun /var/tmp/opencode-probe/probe-rollback.ts` | `truncateRunAfter` trimmed snapshots 8→6 / day logs 7→5 but retained all 9 ledger rows and reset watermark to 0; rescan restored watermark 7 with **no** ledger duplication; deleting every `ledger`/`events` row left replay frames 7 and postings 7 unchanged |
| Persisted 365-day season | `bun /var/tmp/opencode-probe/probe-year.ts` | 1460 steps (year 1, day 1, morning, tick 1460); watermark `393/3` == state postings/events `393/3` == ledger/event rows `393/3`; snapshots 1825, distinct hashes 1461, **364 duplicate rows**, 364 duplicate ticks |
| Duplicate-frame detail | `bun /var/tmp/opencode-probe/probe-detail.ts` | 364 groups of two snapshots sharing one `state_hash` and tick (e.g. ids 270/271, tick 216, day 55, phase morning, identical hash) |
| Snapshot completeness | `bun /var/tmp/opencode-probe/probe-complete.ts` | deleting a middle snapshot row was rejected by SQLite (`FOREIGN KEY constraint failed`), so FK references protect row removal |
| Nightly-mode cadence | `bun /var/tmp/opencode-probe/probe-nightly.ts` | at tick 2 state had 3 postings but watermark/ledger still 2; night→morning (tick 4) watermark jumped to 7 — cursor advances per night snapshot, not per phase |
| CLI seed-1 no-op year | `bun src/farmbench/cli.ts run --seed 1` | `steps:1460`, `finalHash:21cf24d5c9e9879…`, `navCents:20052656` |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about watermarks/cursors before it commits.
2. [Watermark read](02-watermark-read.md) — `readWatermarks` and whether it is the authoritative cursor source.
3. [Commit phase](03-commit-phase.md) — `commitSessionPhase` / `commitPhaseImpl` and exactly-once advancement, including retry.
4. [Watermark write](04-watermark-write.md) — `writeWatermarks` atomicity with the row append, and rollback/rescan drift.
5. [Row parsing](05-row-parsing.md) — `parseSnapshotRow`, cursor-bounded reads, and what replay actually reads.
6. [Rollback probe](06-rollback-probe.md) — forced `truncateRunAfter` rescan, skips and duplicates.
7. [Replay probe](07-replay-probe.md) — full replay, tick seeking, and duplicate frames across a 365-day year.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the fixed-seed year proves and where cursors cannot change a decision.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — replay stores a byte-identical duplicate snapshot for ~364 of 365 days and `seekCursor` cannot address both frames: `persistReflectionResolution` commits an unchanged morning state at the same tick, with no dedup on `(run_id, tick, state_hash)`.
2. **High** — `readWatermarks`/`writeWatermarks` bound `ledger`/`events` tables that **no production code reads**; replay and settlement read `state_json`, so the append cursor cannot change any decision — the suspected advisory seam is real.
3. **High** — `commitPhaseImpl` is not idempotent: a retried commit duplicates day-log/snapshot/transcript rows and emits duplicate timeline ids, so "advance exactly once per commit, including on retry" fails at the store seam.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md` (plans/, deferred/, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/runner-internals.md#Replay timelines and perturbation`, `lat.md/persistence.md#Run store`, `lat.md/cli-and-operations.md#Replay and reporting`, `lat.md/simulation.md#Phase clock`, `lat.md/design-decisions.md#Immutability`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/season-workflows.md#Progress and resume`.

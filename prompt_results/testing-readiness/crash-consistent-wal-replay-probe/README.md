# Crash-consistent WAL replay probe - testing-readiness record

Prompt: `prompts/testing_prompts/55-crash-consistent-wal-replay-probe.md`.

Lens: hard process death in the middle of a Night pass, then reopen the run
directory and replay. Persona: an operator; fixed seed `1`; no live model
provider was invoked.

**Verdict: PASS WITH NOTES.** Durability is phase-granular: one SQLite WAL
transaction with `synchronous = FULL` writes the day log, snapshot, transcript
slice and grid rows together, and a SIGKILL probe showed uncommitted work is
discarded while committed rows survive. Replay from a persisted mid-day
snapshot reproduced the uninterrupted run hash exactly. The gaps are that there
is no per-Night-pass write-ahead journal, transcript rows are not deduplicated
on re-commit, and the pre-archive WAL checkpoint ignores SQLite's busy result.

**Technical result:** exactly-once holds for day logs, snapshots, ledger and
event rows (content-addressed); transcript rows duplicate on a re-commit.
Manifest, snapshot row hash and archive verification all reject tampering.

**Economic result:** a crash cannot half-post a ledger entry or lose a Night
effect - the Night is either fully committed by the phase transaction or re-run
deterministically from the prior snapshot. No score drift was observed on
resume.

## Documents

| # | Interruption point | Document | Headline |
|---|---|---|---|
| 1 | Commit boundary and WAL | [01-atomic-commit-and-wal.md](01-atomic-commit-and-wal.md) | One transaction per phase; FULL sync; kill probe clean. |
| 2 | Replay and exactly-once | [02-replay-and-exactly-once.md](02-replay-and-exactly-once.md) | Rows converge except transcript; no per-pass journal. |
| 3 | Chain validity and determinism | [03-chain-validity-and-determinism.md](03-chain-validity-and-determinism.md) | Manifest/row/archive verify; resume hash identical. |

## Evidence labels

- **source-verified** - `src/farmbench/persistence/run-store.ts`,
  `snapshot-storage.ts`, `archive.ts`, `run-manifest.ts`, `atomic-write.ts`,
  `src/farmbench/runner/session-commit.ts`, `src/farmbench/engine/tick.ts`,
  `src/farmbench/core/canonical.ts`.
- **runtime-probed** - scratch probe scripts against a temp run store
  (`/tmp/opencode/probe55.ts`, `/tmp/opencode/probe55-resume.ts`); see
  [verification.md](verification.md).
- **committed-artifact** - `lat.md/persistence.md`,
  `lat.md/provenance-integrity.md`, `lat.md/finance-night.md`.

See [findings-and-fixes.md](findings-and-fixes.md).

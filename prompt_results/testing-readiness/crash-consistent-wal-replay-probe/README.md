# Crash-consistent WAL replay probe - testing-readiness record

Prompt: `prompts/testing_prompts/55-crash-consistent-wal-replay-probe.md`.

Lens: a hard process death in the middle of a Night pass must replay exactly once from the write-ahead journal. Persona: an operator who kills the process between Night passes and reopens the run; no live provider was invoked.

**Verdict: PASS WITH NOTES.** Durability is at the phase-commit boundary: one SQLite WAL transaction with `synchronous = FULL` writes the day log, snapshot, transcript and grid rows together, and archive/verify rebuild rather than trust. There is no per-Night-pass journal - a crash mid-Night loses the whole uncommitted Night, which the deterministic engine re-runs - and the WAL checkpoint before archiving is not checked for busy completion.

## Documents

| # | Interruption point | Document | Headline |
|---|---|---|---|
| 1 | Commit boundary and WAL | [01-atomic-commit-and-wal.md](01-atomic-commit-and-wal.md) | One transaction per phase; FULL sync; no partial rows. |
| 2 | Replay and exactly-once | [02-replay-and-exactly-once.md](02-replay-and-exactly-once.md) | Recovery granularity is the phase; content-addressed ledger rows converge. |
| 3 | Chain validity and determinism | [03-chain-validity-and-determinism.md](03-chain-validity-and-determinism.md) | Manifest/row hashes verify; a fresh seed run reproduces state. |

## Evidence labels

- **source-verified** - `src/farmbench/persistence/run-store.ts`, `archive.ts`, `snapshot-storage.ts`, `run-manifest.ts`, `src/farmbench/engine/tick.ts`, `core/canonical.ts`.
- **committed-artifact** - `lat.md/persistence.md`, `lat.md/provenance-integrity.md`, `lat.md/finance-night.md`.
- **runtime-probed** - none: a kill-and-reopen probe needs a full season fixture and a process supervisor; the transaction and recovery code paths were read instead.

See [findings-and-fixes.md](findings-and-fixes.md).

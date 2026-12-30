# Testing prompt: The crash-consistent write-ahead replay probe

Runtime probe for `prompts/testing_prompts/55-crash-consistent-wal-replay-probe.md`.
Executed 2026-12-29 with `--seed 1` through the deterministic dispatcher path
(no model provider invoked). Probe scripts and raw evidence live in
[`probes/`](probes/).

## Verdict

**Pass with one design gap** — a hard SIGKILL in the middle of a Night pass
neither double-posts nor loses the pass, the recovered chain verifies, and a
fresh seed-1 run reproduces the recovered state byte-for-byte. However the
durability mechanism is **deterministic re-tick from the last committed
snapshot**, not a write-ahead journal: no journal entry is written before the
Night pass mutates state.

| # | Prompt requirement | Result | Evidence |
|---|---|---|---|
| 1 | Journal exists before Night mutates state | **Fail (gap)** | no journal table/row exists; see [01-atomic-commit-and-wal.md](01-atomic-commit-and-wal.md) |
| 2 | Exactly-once posting on replay | **Pass** | 19 postings, unique, identical to clean run; see [02-replay-and-exactly-once.md](02-replay-and-exactly-once.md) |
| 3 | No lost pass | **Pass** | 16 postings + Night effects present after resume; hash equals clean run |
| 4 | Chain validity after recovery | **Pass** | 5 snapshots revalidated, manifest + archive verify, tamper rejected with `STATE_HASH_MISMATCH` / `ROW_HASH_MISMATCH` |
| 5 | Replay determinism | **Pass** | resumed = clean = fresh = `23f7d9e4…` |

## Interruption points exercised

| Interruption point | Scenario | Outcome |
|---|---|---|
| Process dies after Night mutation, before commit | A — `probes/scenario-night-crash.ts` | [02-crash-before-night-commit.md](02-crash-before-night-commit.md) |
| Process dies inside the commit transaction | B — `probes/scenario-midtx-crash.ts` | [03-crash-mid-commit-transaction.md](03-crash-mid-commit-transaction.md) |
| Process dies immediately after the Night commit | C — `probes/scenario-night-committed-crash.ts` | [04-crash-after-night-commit.md](04-crash-after-night-commit.md) |

## Source anchors resolved (evidence class `source-verified`)

| Anchor | Status |
|---|---|
| `src/farmbench/persistence/atomic-write.ts` (`writeFileAtomic*`) | present, exported, used |
| `src/farmbench/persistence/run-store.ts` (`commitPhaseImpl`, `truncateRunAfterImpl`, `checkpointRunImpl`) | present |
| `src/farmbench/persistence/snapshot-storage.ts` (`writeSnapshotImpl`, `persistLedgerAndEvents`, `parseSnapshotRow`) | present |
| `src/farmbench/persistence/run-manifest.ts` (`verifyRunManifest`) | present, exported |
| `src/farmbench/persistence/archive.ts` (`writeRunArchiveManifest`, `verifyRunArchiveManifest`) | present, exported |
| `src/farmbench/engine/tick.ts` (`runTick`) | present, exported |
| `src/farmbench/core/canonical.ts` (`canonicalHash`) | present, exported |
| `lat.md/persistence.md`, `lat.md/persistence-formats.md`, `lat.md/finance-night.md`, `lat.md/provenance-integrity.md#Snapshot integrity` | resolved |

## How to reproduce

```sh
bun prompt_results/testing-readiness/crash-consistent-wal-replay-probe/probes/run-probe.ts
```

The orchestrator writes `probes/probe-evidence.json`. CLI verification of the
recovered directory:

```sh
bun src/farmbench/cli.ts verify-run <nightDir>
bun src/farmbench/cli.ts replay <nightDir> --resume --until-day 2 --strict
```

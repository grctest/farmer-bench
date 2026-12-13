# Crash-consistent write-ahead replay probe

Durability audit: a hard process death in the middle of a Night pass must not
double-post a ledger entry, lose an effect that was already committed, or break
the state / row-hash / manifest chain.

## Verdict

**Partially functional.** Crash *consistency* is real and source-verified:
SQLite runs in WAL with `synchronous = FULL`, one phase commit is one
transaction, ledger/event rows are content-addressed behind append watermarks,
snapshots dedupe on `(run_id, tick, state_hash)`, and manifests/archives
re-derive their hashes on read. The probe's literal premise - a **per-Night-pass
write-ahead journal entry replayed exactly once** - is not implemented. The
durability unit is the phase commit; an in-flight Night pass is discarded and
recomputed from the last committed snapshot, which is crash-consistent but is
not journal replay. The replay-resume verification path is also broken: it
compares hashes from two different hash families, so `--strict` can never pass
when it actually advances.

## Evidence setup

- Seed: 1 (as suggested by the brief; runtime not re-probed).
- Ruleset: current (`realism_v1`). Opening: canonical standard opening. Horizon: 365 days.
- Runtime: **not re-probed**. No process kill, no test suite, no check chain, no
  model provider. Every claim below is `source-verified` only.
- Design docs read: `README.md` plus the non-test `lat.md/*.md` pages; the
  load-bearing ones for this probe are `persistence`, `persistence-formats`,
  `provenance-integrity` (Snapshot integrity), `finance-night` and
  `state-model`.

## Interruption points covered

| Document | Interruption point | Objective |
| --- | --- | --- |
| [01-interruption-during-night-fold.md](01-interruption-during-night-fold.md) | Kill inside the Night fold, before any commit | 1. Journal exists |
| [02-interruption-during-phase-commit.md](02-interruption-during-phase-commit.md) | Kill inside the phase-commit transaction | 2. Exactly-once posting |
| [03-interruption-after-commit-before-resume.md](03-interruption-after-commit-before-resume.md) | Kill after a commit, before the next pass / on reopen | 3. No lost pass |
| [04-interruption-and-chain-validity.md](04-interruption-and-chain-validity.md) | Kill before manifest/archive seal; read-back chain | 4. Chain validity |
| [05-interruption-and-replay-determinism.md](05-interruption-and-replay-determinism.md) | Resume verification vs a fresh seeded run | 5. Replay determinism |
| [06-interruption-provider-and-progress-journals.md](06-interruption-provider-and-progress-journals.md) | Kill during inference-request / season-progress journal writes | journal completeness |
| [07-interruption-batch-rollback.md](07-interruption-batch-rollback.md) | Kill between in-memory rollback and durable truncate | exactly-once under rollback |

## Findings

Critical 0, High 0, Medium 4, Low 5. See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

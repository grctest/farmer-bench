# Crash-consistent write-ahead replay probe

Durability audit: a hard process death in the middle of a Night pass must not
double-post, lose a committed pass, or break the state/row-hash chain.

## Verdict

**Partially functional.** Crash *durability* is real: SQLite runs in WAL with
`synchronous = FULL`, phase commits are single transactions, ledger/event rows are
content-addressed with append watermarks, snapshots dedupe on `(run_id, tick, state_hash)`,
and manifests/archives verify the chain. But the probe's specific premise - a
**write-ahead journal entry per Night pass** that is replayed exactly once - is not
implemented. The unit of atomicity is the phase commit; an interrupted Night pass is
*discarded and deterministically recomputed* from the last checkpoint, not replayed from a
journal.

## Technical result

- Committed Night effects are exactly-once: watermarks + content-addressed rows + snapshot
  dedupe prevent re-posting on retry (`persistence/snapshot-storage.ts:142-160`,
  `run-store.ts:1178-1211`).
- An uncommitted Night pass leaves no durable trace; on reopen the run resumes from the
  newest snapshot and re-runs deterministically from the seed.
- Row hashes and grid checksums are re-verified on read; manifest/archive verification
  re-derives roots.

## Economic result

No double-posted ledger entry, indemnity, wage or upkeep charge survives a crash: the
watermark logic re-scans and inserts idempotently. The economic cost of an interrupted
pass is recomputation, not duplication. Runtime outcome not re-probed.

## Evidence setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed**.

## Stages

- [stage-journal-exists.md](stage-journal-exists.md)
- [stage-exactly-once-posting.md](stage-exactly-once-posting.md)
- [stage-no-lost-pass.md](stage-no-lost-pass.md)
- [stage-chain-validity.md](stage-chain-validity.md)
- [stage-replay-determinism.md](stage-replay-determinism.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

Medium 1, Low 2. See [findings-and-fixes.md](findings-and-fixes.md).

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional** (unchanged after re-verification against current source).

Counts: confirmed 3, corrected 0, invalidated 0, new 0. MED-1, LOW-1 and LOW-2
all reproduce at the cited locations. See `findings-and-fixes.md` and
`verification.md`.

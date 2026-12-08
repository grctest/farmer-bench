# Schema-version migration gate farmer

Audit lens: **unsupported schema versions are rejected and forward-only migrations run before any snapshot read or commit**. Entity: an AI agent that runs a season, commits each phase, then opens the store at a legacy and a future version and attempts a snapshot read and a commit through each.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: **unchanged** (Partially functional). The gate at store-open is real: writable opens run forward migrations and reject future versions; read-only opens reject both legacy and future versions. The remaining weakness is that the row-level readers (`parseSnapshotRow`, `readSnapshotImpl`) and `readSchemaVersion` itself carry no version assertion, so the v5 watermark is only indirectly enforced by the open path - and a future-version row is equally unchecked.

## Technical vs economic result

- Technical: version rejection works at `openRunStore`. Migration is forward-only and transactional. A null `state_hash` on a legacy row is accepted without a `>= 5` check.
- Economic: an agent using the public store cannot read a pre-v5 row without migration; a lower-level caller holding a `Database` can.

## Documents

| Document | Stage |
| --- | --- |
| [stage-1-orientation.md](./stage-1-orientation.md) | Agent sees current and latest schema version |
| [stage-2-version-read.md](./stage-2-version-read.md) | `readSchemaVersion` authoritative |
| [stage-3-legacy-store.md](./stage-3-legacy-store.md) | Forward migrations before reads |
| [stage-4-future-store.md](./stage-4-future-store.md) | Newer store rejected |
| [stage-5-watermark-gate.md](./stage-5-watermark-gate.md) | v5 watermark only after migration |
| [stage-6-snapshot-read.md](./stage-6-snapshot-read.md) | Every read entry point gated |
| [stage-7-commit-gate.md](./stage-7-commit-gate.md) | Legacy/future store blocks commit |
| [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Tests show migration-before-read |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings |
| [verification.md](./verification.md) | What was and was not verified |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**. Evidence classes: source-verified, committed-artifact, historical.

## Enhancement pass

Re-verified against current source (2026-12-07). Counts: confirmed 1,
corrected 1, invalidated 0, new 1. FB11-M1 was corrected to note that
`parseSnapshotRow` has no version bound at all (future rows too); NEW-01 records
the v10 row-hash backfill gap, canonical ID F-06-1 in postcommit-immutability-farmer.
Runtime not re-probed.

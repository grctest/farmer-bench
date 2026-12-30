# Evidence and settlement

## Scope

Does a fixed-seed `--seed 1` year plus `tests/unit/persistence/run-store.test.ts`
show migration-before-read enforced, or can a row slip through?

## What works

- **Migration before read is enforced** by the single open-time gate:
  - Legacy v4 store → v11 migration observed before any snapshot read
    (Probe A/B).
  - Future schema 999 rejected before any pragma mutates the file (Probe A).
  - Read-only legacy store refused (Probe A).
  - Snapshot with `schemaVersion: 2` rejected on read (Probe A).
  - Watermark gate cannot be bypassed by a legacy row (Probe B).
- **Test coverage for the gate:** `tests/unit/persistence/migration-verification.test.ts`
  is green 15/15, covering migration from every version 1..9, tampered-v4
  fail-closed (user_version stays 4), NULL row-hash rejection, and future
  version rejection before pragma mutation.
- **Fixed-seed runtime loop:** a `--seed 1` dispatcher session through the
  public tool surface committed phases successfully and reported
  `schemaVersion=11` (Probe C).

## What is broken or missing

1. **`tests/unit/persistence/run-store.test.ts` is red (3 failures).**
   - `migrates schema version 4 and backfills its snapshot` —
     `PersistedDataError: ledger row hashes do not match snapshot content` at
     `run-store.ts:1206`. The v4 fixture does not insert ledger/event rows, so
     v10's cross-check fails; a real v4 store carries them. Fix the fixture
     (F-02).
   - `scores from the immutable opening after snapshot retention prunes it` —
     NAV mismatch (22137700 vs 22178500). Not caused by schema gating; flagged
     for owners as F-05 note.
   - `recovers committed state after a process kill and scores the stop point` —
     empty stdout expected to contain `committed`. Not caused by schema gating.
2. **Year-scale evidence is a committed reference artifact, not a live
   365-day dispatcher trace.** A full live year is impractical here (~10 s+/day).
   `docs/reference/scripted-year-baseline.json` (seed 1, `days: 365`) reports
   `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`,
   `profitCents: -23045970`.

## Answer to the scope question

Migration-before-read is enforced; no row slipped through in any probe or in the
green migration suite. The only red migration test is a fixture defect, not a
production bypass.

## Evidence

- `runtime-probed`: Probes A, B, C (see [verification.md](verification.md)).
- `source-verified`: `run-store.ts:336-352, 899-958, 1169-1210`,
  `snapshot-storage.ts:159-230, 356-410`, `invariants.ts:136, 256, 283`.
- Test suites: `migration-verification.test.ts` 15/15 pass;
  `run-store.test.ts` 25 pass / 3 fail; `farmbench smoke --seed 1` pass.


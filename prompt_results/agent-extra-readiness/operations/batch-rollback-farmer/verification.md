# Verification - batch-rollback farmer

## Fixed setup

- Seed: 42 (the prompt's `--seed 1` intra-batch probe was not run; no dispatcher probe authorized).
- Ruleset: current / `realism_v1` per session defaults.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime: **not re-probed**.

## What was verified (source-verified)

- `invokeBatch` snapshots before the loop and restores + breaks on the first failed step (`src/farmbench/runner/dispatcher.ts`, 1698-1739).
- `snapshotSessionMutable` deep-clones the grid store and holds `run` by reference (`src/farmbench/runner/session-snapshot.ts`, 67-99; `cloneGridStore` 55-63).
- `restoreSessionMutable` restores captured seams, keeps failure/lock counts monotonic, truncates the durable tail (`session-snapshot.ts`, 102-160).
- `harnessErrors` is a mutable session field that is neither captured nor restored (`dispatcher.ts`, 297, 993).
- Live callers of `invokeBatch`: `providers/session.ts:985`, `runner/play.ts:226`, `season/human-baseline.ts:225`.

## What was NOT verified

- No runtime batch was executed, so the actual intra-batch before/after state has not been observed.
- Grid checksum equality across a failed batch was not measured.
- The `CERT_EXAM_FAILED` no-restore exception was read in source only.

## Search queries used

- `invokeBatch|restoreSessionMutable|snapshotSessionMutable` over `src/farmbench`.
- `harnessErrors` over `src/farmbench`.
- `capacityResources =` over `src/farmbench`.
- `GridTickSnapshot` over `src/farmbench`.
- `rolledBack|ROLLED_BACK` over `src/farmbench`.

## Evidence summary

| Claim | Class | Source |
|---|---|---|
| Snapshot/restore pair wired into batch | source-verified | dispatcher.ts 1698, 1728 |
| Grid deep clone | source-verified | session-snapshot.ts 38-63 |
| `run` by reference | source-verified | session-snapshot.ts 71, 106 |
| `harnessErrors` omitted | source-verified | session-snapshot.ts 10-35 vs dispatcher.ts 297 |
| Monotonic strikes | source-verified | session-snapshot.ts 122-134 |

Recommended next evidence: a `--seed 1` dispatcher script that batches `[valid mutation, failing call, valid mutation]` and dumps `stateHash`, `navCents`, `grid` checksum and `harnessErrors` before/after.

# Worker illness and reassignment audit

Fresh source-only audit of the seeded temporary worker-illness path and the
reassignment of queued work away from an unavailable hand.

## Fixed scenario

| Input | Choice |
|---|---|
| Seed | `worker-illness-audit-1` |
| Ruleset | single mode (`realism_v1` is the baseline; no ruleset flag) |
| Opening scenario | default `createRun` opening state (owner + starting cash/land) |
| Horizon | 30 days (well inside one crop year) |
| Entry point | `createSession` on the default run, standard systems |

Because this is a source-only audit, no run was executed: onset day, worker
id and duration for that seed are **deterministic by construction** but were
**not re-probed at runtime**. Every statement below is source evidence
(committed-artifact/historical claims are not used).

## Documents

| File | Step |
|---|---|
| `01-onset.md` | seeded Night illness roll and determinism |
| `02-availability.md` | exclusion from work, bounded persisted absence |
| `03-reassignment.md` | rejecting the ill worker and rebinding the order |
| `04-recovery.md` | Night clear of an expired absence |
| `05-observation-invariants.md` | notices, status views, state validation |
| `findings-and-fixes.md` | gaps with exact symbols and regression scenarios |

## Summary

The illness mechanism is small and well bounded: a per-worker-night seeded
roll, a 2-4 day persisted absence, exclusion from all work via
`workerAvailable`, deterministic reassignment at dispatch, and Night recovery.
The gaps are misleading remedy hints (`OPERATOR_EXHAUSTED` → `rest_worker`
for an illness that rest does not cure) and one supervisor path
(`delegate_work_order`) that checks role but not illness.

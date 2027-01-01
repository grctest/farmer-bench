# Stage 08 — Session snapshots and perturbation

## Promise

`snapshotSessionMutable`/`restoreSessionMutable` roll back a rejected batch, and `applyPromptPerturbation`/`translatePerturbedCall` preserve canonical calls for all profiles.

## Observed

`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` captures run identity, counters, failure counts, locked calls, idempotency, transcript, grid store, rollup cache and checkpoint. `restoreSessionMutable` restores all of these, merges failure counts/locked calls monotonically (so strikes are not erased), re-clones grid entries and truncates durable rows after the checkpoint.

Probe:
```
rollback true transcript 6 was 6 after 7
```
After invoking `get_observation` (transcript grew to 7) and restoring, state hash matched and transcript reverted to 6.

`src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILES` defines baseline, reworded, renamed, reordered, units. Probe:
```
perturb profiles baseline,reworded,renamed,reordered,units
renamed prompt "Available tools: get_observation_v2, sell_spot_v2 (+2 more in native schemas)."
translate renamed get_observation
canonical under renamed -> get_observation_v2_v2
translate units {"acres":24.711}
```
`translatePerturbedCall` maps `get_observation_v2` back to `get_observation`; an agent-supplied canonical name under the renamed profile becomes a non-matching double-suffix name so the dispatcher rejects it as `UNKNOWN_TOOL`; acres are converted to hectares.

## Verdict

**Works.** Rollback preserves canonical state and perturbation is reversible without touching canonical tool semantics.

## Fix

None.

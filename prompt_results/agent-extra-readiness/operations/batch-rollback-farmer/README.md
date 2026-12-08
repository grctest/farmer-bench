# Batch-rollback farmer audit

Lens: a failed batch restores every mutable seam that the snapshot actually captures, through the public tool surface and the 365-day season. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized); every claim below is source-verified or committed-artifact evidence.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** The transactional batch path is real and wired: `invokeBatch` snapshots, restores on the first failed step, breaks before later calls, and rewrites earlier envelopes to a restored state hash/NAV. One mutable session seam (`harnessErrors`) is not captured, one captured-by-reference seam (`run`) is only correct under the engine's immutable-state convention, and the transcript is restored by length only, so a trimmed transcript cannot roll back.

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed). Counts: **3 confirmed / 0 corrected / 0 invalidated / 1 new**. Findings: [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary). The verdict is unchanged; F09-1..3 were confirmed with their fixes, and NEW-01 was added (canonical: `concurrent-rollback-snapshot-farmer#F15-2`).

**Technical result:** rollback of the captured seams (round counters, reflection state, failure/lock maps, idempotency, transcript lengths, grid store, checkpoint) is implemented and live.
**Economic result:** a failed batch returns the envelope NAV/state hash to the pre-batch values, so no phantom gain is booked; failure counts and three-strike locks intentionally survive (documented), so a failed batch still costs strikes.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Snapshot | [stage-2-snapshot.md](stage-2-snapshot.md) | Partial (harnessErrors omitted) |
| 3 Batch execute | [stage-3-batch-execute.md](stage-3-batch-execute.md) | Functional |
| 4 Failure trigger | [stage-4-failure-trigger.md](stage-4-failure-trigger.md) | Functional |
| 5 Restore | [stage-5-restore.md](stage-5-restore.md) | Partial |
| 6 Grid residue | [stage-6-grid-residue.md](stage-6-grid-residue.md) | Functional |
| 7 Resume/carry-over residue | [stage-7-resume-carryover.md](stage-7-resume-carryover.md) | Functional (immutability-dependent) |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partial (no seam diff) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

## Key sources

- `src/farmbench/runner/dispatcher.ts#invokeBatch` (1655-1797)
- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` (67-99), `#restoreSessionMutable` (102-160)
- `lat.md/runner-internals.md#Session snapshots and perturbation`
- `lat.md/tools.md#Dispatcher sessions`

# Stage 7 — Resume/carry-over residue

Question: do work-order carry-over fields inside `run.state` survive because `run` is held by reference?

## Verdict

**No — not by design.** Holding `run` by reference is a correct reversion point precisely because the
engine replaces `session.run` with new objects; the fields would revert if a restore were called.
The real risks are (a) no in-batch mutation guard on that reference and (b) no observability read for
the carry-over seam.

## What works

- **source-verified** `snapshot.run = session.run` (`session-snapshot.ts:71`) and
  `restoreSessionMutable:106` reassigns that reference. Tool handlers return replacement states
  (`{ state, code, data }`, `lat.md/tool-plumbing.md`) that the dispatcher commits, and phase advance
  replaces `session.run`, so `run.state` is never mutated in place in normal operation
  (`lat.md/design-decisions.md#Immutable state`).
- **source-verified** the carry-over fields themselves are defined in
  `engine/scheduler/carry-over.ts` (`setResumeConditions`, `resumeConditionsMet`,
  `autoResumeDecision`, `MACHINE_HOLD_DAYS` 5, `AUTO_CANCEL_PAUSED_DAYS` 21, `OVERDUE_BUMP_CAP` 7),
  documented at `lat.md/scheduler.md#Carry-over and resume` (:65-74). Because they live in `run.state`,
  the reference restore reverts them wholesale — including `pausedReason`, `pausedDay`,
  `pausedYearIndex`, `overdueBumps`, `resumeConditions`, `resumeAfterTick`, `committedZones` and
  `zoneProgress`.
- **source-verified** flag-gated mitigation added since the prior audit: `facade.ts#finalizeRun`
  (:88-92) deep-freezes state under `FARMBENCH_VERIFY_CACHE=1`, `dispatcher.ts#verifySnapshotCache`
  (:571-579) invalidates a stale `snapshotCache`, `availableTools` requires a matching
  `toolNameCache` hash, and `dispatcher.ts#rawCallIdKey` (:909-918) namespaces raw provider call ids
  (`lat.md/design-decisions.md:35,37`).

## Gaps

- The snapshot does not freeze or hash the held `run` **at batch time**. `finalizeRun` freezes at
  `createRun`/`restoreRun`, not at `snapshotSessionMutable`; an in-place writer executed during a batch
  on `run.state` would silently survive a reference restore. This was the prior audit's F4, now only
  partially mitigated.
- None of the carry-over fields is surfaced by a dedicated status read. `get_action_capacity`
  (`scheduler.ts:194`) publishes only `pausedOrders` with `id/status/pausedDay/predictedClearTick`
  (:250-264); `get_work_order_resume` (:1176) returns a verdict; `get_grid_status` publishes only
  `dirtyZones` from partial `zoneProgress`. An agent cannot confirm the reversion byte-for-byte.
- Certification exams are isolated from batches (`invokeBatch:1785-1798`) because their fee/cooldown
  must commit; with no rollback this isolation is a workaround, not evidence of atomicity.

## Fix

- Under `FARMBENCH_VERIFY_CACHE=1`, hash `session.run.state` in `snapshotSessionMutable` and re-check it
  in `restoreSessionMutable` (throw on drift), or deep-freeze the held run for the batch duration.
- Add the carry-over fields to `get_work_order_resume`'s data (`pausedReason`, `pausedYearIndex`,
  `overdueBumps`, `resumeConditions`, `resumeAfterTick`, `committedZones`, `zoneProgress`) so the
  before/after comparison covers stage 7.

## Evidence

source-verified; committed-artifact for `lat.md/design-decisions.md#Immutable state`. No runtime probe.

# Agent-memory-archival-recall farmer audit

Narrow lens: an agent must be able to recover overwritten memory entries from the bounded archive, and overflow and scratchpad clearing must be honest and observable.

## Overall verdict

**Fully functional -> Fully functional** (re-confirmed; no severity change). Overwritten and deleted values are archived with reason and stamp, the archive is bounded at 1,000 entries with a cumulative overflow count, it pages back by section and entry id, the scratchpad clears only at a day boundary without reflection and is snapshotted, and the archive is persisted. Three Low-severity edge defects are recorded and all three re-verified in current source.

## Enhancement pass

Re-verified every material claim against current `src/farmbench`: confirmed 3 (ME-1, ME-2, ME-3), corrected 0, invalidated 0, new 0. Fixes ME-1 and ME-2 are valid as written; ME-3's fix is valid but should state that the structured `entries` map is copied before mutation. Evidence classes: all source-verified; runtime not re-probed (no dispatcher probe authorized). See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary) and [verification.md](./verification.md#enhancement-pass).

## Technical vs economic result

- Technical: all five stages work end to end.
- Economic: not applicable; this lens is about information retention, not cash or NAV.

## Documents

- [stage-1-archival-recall.md](./stage-1-archival-recall.md)
- [stage-2-patch-discipline.md](./stage-2-patch-discipline.md)
- [stage-3-observable-overflow.md](./stage-3-observable-overflow.md)
- [stage-4-scratchpad-lifecycle.md](./stage-4-scratchpad-lifecycle.md)
- [stage-5-persistence.md](./stage-5-persistence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

# Stage 3 — Machine hold

**Design claim.** `lat.md/scheduler.md#Carry-over and resume`: a paused order keeps its machine for `MACHINE_HOLD_DAYS = 5`, then goes stale; the hold must survive day 365.

**Source-verified chain.** `carry-over.ts#isStale` (`:280-289`) returns `pausedDays(order, currentDay, currentYearIndex) > MACHINE_HOLD_DAYS` for any paused status. `releaseStaleMachine` (`:297-309`) drops `machineId` and sets `stale: true` once stale; `reassignStaleMachine` (`:319-338`) is the way back. `nightlyOperatorRelease` (`:346-352`) separately frees operators every night.

**Live caller.** `engine/scheduler/index.ts:1924-1929` calls `releaseStaleMachine(carried, completedClock.day, completedClock.yearIndex)` on the Night pass, so the hold is keyed to `absoluteRunDay` across the boundary. Idle-while-paused hours are accumulated at `:1942-1944` while the machine remains bound.

**What works.** The hold elapses in continuous days; a pause spanning the boundary releases the machine after 5 absolute days rather than resetting at day 1 of the new year. The night path and the tool `autoResumeDecision` share the same `isStale`/`pausedDays` math, so read and mutate paths agree.

**What is broken/missing.** `MACHINE_HOLD_DAYS` uses strict `>` (`:288`), so a hold of exactly 5 days is still active and day 6 releases it; the docs say "5 days" without stating the boundary convention (contrast `isPastAutoCancelThreshold` which uses `>=`). Also no agent-facing view exposes hold-remaining days.

**Fix.** Document the `> 5` convention in `lat.md/scheduler.md#Carry-over and resume` and expose `machineHoldRemainingDays` in the proposed `carryover` observation view; optionally align to `>=` if "5 days" is meant inclusively.

**Evidence class:** source-verified. No runtime probe run.

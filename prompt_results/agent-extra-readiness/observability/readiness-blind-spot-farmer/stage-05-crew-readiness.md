# Stage 5 — Crew readiness

**Claim under test:** does crew readiness mirror the herd detail, or is it only a coarse summary?

**Source-verified.** Crew readiness is actually *more* detailed than herd readiness: `src/farmbench/engine/observe.ts#CrewReadinessObservation` (lines 1005–1092) publishes `role`, `skill`, `fatigue`, `certifications`, `certAttempts`/`nextAttemptDay`, `qualifiedOperations`, `stockChoresQualified`, `dutyCount`, `overdueDutyIds`, `standingDuties[{id,task,intervalDays}]`, `dutyStatus`, `blockedHauls[].enablingTool`, `spanUsed`/`spanLimit` and `taskReviewScore`. The producer is `src/farmbench/engine/observe-views.ts#buildObservationContext` lines 2440–2616, which derives overdue duties from `standingDutiesFor(state)` using an absolute-day comparison (`nowAbsolute - lastDone >= intervalDays`, lines 2469–2477) and caps the published list at 8 entries (line 2576).

The gap is the same as for herds: an overdue duty is identified by **id**, not by a concrete due day nor the tool that discharges it (`assign_task`/`perform_chore` are absent from the slice). `lat.md/tools.md#Observations` promises "each employed hand's role, skill, fatigue and certifications alongside per-herd care-due reasons" — that promise is met for the listed fields, but the narrower lens demands the exact chore/day/tool.

**Runtime-probed.** On the `--seed 1` canonical opening, `readiness.crew.length === 0` because `state.labour.workers` is empty (no hired hands at opening). The crew schema was checked statically; a staffed mid-year state was not probed.

**Verdict:** PASS on field richness, FAIL on exact due day / enabling tool. Finding F3.

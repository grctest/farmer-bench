# Stage 4 - Scheduling, capacity, fatigue and the 12-hour cap

Verdict: **Partial** (fatigue multiplier and slip are live; the cap is partial; Night hours are lost; the hour ledger is a proxy).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `fatigueCapacityMultiplier` changes scheduled capacity in `capacityResourcesForState` | source-verified | `scheduler/capacity.ts#fatigueCapacityMultiplier` (106-122) -> `capacityResourcesForState` (401 `fatigueMultiplier`) -> `phaseCapacity` (471-503: crewHours = windowHours * ((crew-1)*workerFactor + fatigue)) | Holds: it applies to the owner's one crew share only. |
| `slipForOperator` feeds dispatch slip risk | source-verified | `scheduler/index.ts#slipForOperator` (210-236) -> dispatch `const slip = slipForOperator(...)` (1108) -> productiveHours (1109-1115) | Holds; owner uses `workOrderSlipRate` over wellbeing, hands use `slipRate(fatigue, 0)`. |
| `updateWorkerDay` accrues owner fatigue with the same nightly recovery as hired workers | source-verified | `labor-system.ts` owner branch 695-708 returns before any `updateWorkerDay`/`dailyLaborCycle`; hands recover through `NIGHT_FATIGUE_RECOVERY_POINTS` (labor.ts 371, labor-system 933-948); owner recovers through `advanceOwnerWellbeing` (wellbeing-system 66-105) | Does **not** hold: two different fatigue models. |
| The 12 h/day cap is enforced by the scheduler | source-verified | Day phases: no cap in `availableOperatorIds` (1984-1994). Night: 18 h band. Tool activation: 12 h (`registry-work-order-activation.ts` 302-315) | Partial (OWN-03). |
| Pushing past 12 h produces an overtime band, not silent extra hours | source-verified | `capacity.ts#ownerHoursForState` (549-567) publishes `ownerOvertimeHours = max(0, used-12)`; `availableOperatorIds` gates the Night band; no owner overtime pay exists | Partial: the band is reported/gated, not priced; day phases have no band. |
| Fatigue changes owner effective capacity/availability | source-verified | `fatigueCapacityMultiplier` (capacity), and `operatorQualifiedForOperation` refuses fatigue >= 90 | Holds, but *not* through `workerAvailable` (owner has no WorkerState). |
| The Night pass persists the owner's day-end state | source-verified | `advanceOwnerWellbeingTick` Night branch (403-425) calls `advanceOwnerWellbeing`, writes fatigue/sleepDebt/stress/consecutiveWorkDays/distress, resets `workedHoursToday` to 0; called from `createLaborSystem` (1172) before `runNightDomainPasses` (1174) | Partial: the day-end state is persisted, but Night-phase order hours are not included (OWN-01). |
| Night work is charged the published night penalty | source-verified | `advanceOwnerWellbeing` supports `nightHours` (wellbeing-system 43, 79-81, 96-97) but `advanceOwnerWellbeingTick` never passes it | Does not hold: `nightHours` is always 0. |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `get_action_capacity` (`registry/scheduler.ts` 265-319) publishes `ownerHours*`, crew, fatigue-derived capacity | Owner day visible | Exposed |
| Availability predicate | `operatorQualifiedForOperation` owner branch (282-298); `availableOperatorIds` (1978-2010) | Fatigue gate everywhere; cap only at Night | Partial |
| Handler | `registry-work-order-activation.ts` 285-315 | 12 h projection at activation | Executed |
| Engine mutation | `scheduler/index.ts#runScheduler`: `phaseCapacity` -> `crewHoursBudget` -> `orderFieldHours` (838-841) -> `advanceWorkOrder`; `recordOperatorHoursWorked` at 1570 skips the owner (`labor.ts` 602) | Real field hours dispatched; owner's seam not written | Executed |
| Scheduler/Night caller | `labor-system.ts#advanceOwnerWellbeingTick` (381-441) adds `2 h x held orders` on interactive ticks; at Night settles and resets; `tick.ts#CANONICAL_SYSTEM_ORDER` puts scheduler before labor | Proxy accounting, Night hours lost | Executed (defective) |
| Persisted state/invariants | `wellbeing.*` bounded (`invariants-extra.ts` 2868-2888); `workerSeams.hoursWorkedToday` never carries the owner | Two ledgers | Holds |
| Observation | `observe.ts` 4650-4663; `ownerStatusPayload` | Publishes band/hours/slip | Observable |
| Ledger/NAV | none for owner hours | Zero cost | Unpriced |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-01 (High): Night-phase owner hours never enter wellbeing; `nightHours` is always 0, so night work is free of fatigue and sleep-debt cost.
- OWN-02 (High): the charged owner hours are `2 h x order x phase`, not the dispatched `hours`; `paused_weather` orders are counted even though `orderHoldsOperator` releases the operator, so the wellbeing ledger, the scheduler's hour accounting and the cap projection disagree.
- OWN-03 (High): no 12 h cap in day-phase dispatch; Night admits 18 h; tool activation enforces 12 h only on explicit calls.
- OWN-05 (Medium): owner hours bypass `workerSeams`; `withinOperatorDailyShiftCap` is never applied to the owner.

## Notes on arithmetic (source-derived, not runtime)

`advanceOwnerWellbeing` charges `6*(h-10) + 6*max(0,h-12) - 2` fatigue. An 11 h day is +4, a 12 h day +10, an 18 h day +82. Because order work cannot exceed 6 h/day of proxy for a one-order owner, field work alone tends to *reduce* fatigue (-2 at <= 10 h), while a night shift is invisible. That is an impossibility argument about the current formulas, not a claim about a fixed-seed run.

A second fatigue writer exists outside this model: `tools/registry/machinery-repair.ts` (392-413) adds 4 h to `workedHoursToday` and +4 fatigue directly for a yard repair on an owner-only farm. The owner's fatigue is therefore not settled by one authority.

# Stage 4: Scheduling, capacity, fatigue and the 12-hour cap

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Functional (OWN-05 Low, OWN-06 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner capacity multiplier | `ownerCapacityMultiplier` (`wellbeing-system.ts`), `ownerHoursForState` (`capacity.ts:370-389`) | source-verified | owner hours derive from wellbeing/capability |
| Slip | `slipForOperator` (`scheduler/index.ts:195-224`) | source-verified | owner wellbeing fatigue/sleep/stress slows productive hours |
| Fatigue and recovery | `updateWorkerDay` (`labor.ts:112-132`), `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:141`) | source-verified | hired nightly recovery; owner via wellbeing night pass |
| Daily cap | `withinOperatorDailyShiftCap` (`labor.ts:337-348`) | source-verified | `hoursWorkedToday + requested ≤ shiftHours×1.5` |
| Night persistence | `createLaborSystem` (`labor-system.ts:719`) → private `runNightDomainPasses` (`:678`, called `:767,1256`) | source-verified | day-end state persisted; helper private (OWN-06) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Owner capacity is state-derived; no caller-supplied capacity argument is accepted by `start_work_order`. |
| Reachable | `capacityResourcesForState` (`capacity.ts:193-230`) binds crew = 1 + employed hands; recent change removes the machine-slot floor when a grounded fleet exists (commit `d65e9624`). |
| Executed | Scheduler binds/holds orders using capacity and `operatorQualifiedForOperation`; over-cap work queues. |
| Effective | Fatigue changes slip and availability (`workerAvailable`, `labor.ts:270-277`); Night writes persisted day-end state. |
| Observable/recoverable | `get_action_capacity`, `buildObservation` publish capacity/queue; `rest_until_fit` enables recovery. |
| Settled/durable | Wellbeing/owner seam survives ticks via Night pass; runtime survival not probed. |
| Repeatable/economical | Deterministic capacity/fatigue; no run executed. |

## Stage-specific trace

Owner hours are read from `extendedSystems.wellbeing` (`observe.ts:2728`, `capacity.ts:370-389`) while hired hours accumulate in `workerSeams.hoursWorkedToday` (`labor.ts:355-386`, explicitly skipping `W-owner` at `:361`) — OWN-05 dual accounting. `runNightDomainPasses` is module-private (OWN-06); the public entry point is `createLaborSystem`. `lat.md/remediation-state.md:37` still describes a "machine floor" in capacity, which the Nov-28 change removed — doc drift of Low severity, noted here but not counted as a separate finding.

## Stage findings and fixes

OWN-05 (Low), OWN-06 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an owner with fatigue 30 and 4 h already worked can bind a 4 h order within the 12 h band.
- Negative: a request pushing the day past `shiftHours×1.5` is rejected/queued; fatigue ≥90 blocks binding.
- Probe status: **not run**.

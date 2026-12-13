# Stage 4 - Heat and ergonomics

Persona rotates crews out of heat and repetitive strain. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `set_worker_schedule` | `src/farmbench/tools/registry/labor.ts:956-1056` | reads `workerId`, `timeOffDays` (0-60), `housing`, `shiftHours` ((0,12]), `escalationContact` |
| `rest_worker` | `labor.ts:825-876` | books `timeOffDays` from fatigue; `available` only when a hand is employed |
| Task/chore and work-order assignment | `task-assignments.ts#planChore`, `labor.ts#workerWithinDailyShiftCap`, `registry-work-order-activation.ts:349-363` | shared 1.5x shift-hour daily cap |
| Heat | `safety-system.ts#heatInjuryFactor` (`70-76`), `HEAT_STRESS_TEMP_C` 32 | live `tMaxC` at Night (`labor-system.ts:833-853`) and in status |
| Ergonomics | `safety-system.ts#ergonomicInjuryRate` (`20-39`), `ERGONOMIC_HOURS_THRESHOLD` 6 | strain from hours over 6, fatigue, PPE, certification |
| Injury roll | `labor-system.ts#rollInjury` (`253-317`) | Night only |
| Recovery | `labor.ts#updateWorkerDay` (`171-191`), `NIGHT_FATIGUE_RECOVERY_POINTS`, `workerAvailable` (`465-476`) | fatigue, time off |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | shift/time-off/housing arguments expressible by the provider | **fail** - all three are dropped from the provider schema (WS-03, High) | `mutationToolArgKeys` | source-verified |
| Reachable | `rest_worker` available once a hand is employed; schedule has no available predicate | pass | entries above | source-verified |
| Executed | schedule writes shift/time-off/housing; rest books time off | pass | `labor.ts:1023-1054`, `846-863` | source-verified |
| Effective | heat factor from live weather multiplies the Night injury rate | pass | `labor-system.ts:841-853` | source-verified |
| Effective | repetitive hours over 6 and fatigue raise the strain rate | pass | `ergonomicInjuryRate` | source-verified |
| Effective | rotation reduces exposure | pass through hours per worker (`rollInjury` gated at 6 h/8 h and fed by per-worker `approxDayHours`), but the status readout does not show it (WS-10) | `rollInjury` (`262-268`), `workerStrainExposure` (`safety-system.ts:42-67`) | source-verified |
| Effective | shift bounds and daily cap | pass - shift (0,12], cap 1.5x, `workerAvailable` hours <= 1.5x shift | `labor.ts:465-476,1007-1022` | source-verified |
| Recoverable | rest reduces fatigue (nightly 12/night) and blocks assignment while time off remains | pass | `labor-system.ts:743-768` | source-verified |
| Observable | fatigue/stress/sleep debt/recommendation | pass | `get_wellbeing_status`, `ownerStatusPayload` | source-verified |
| Observable | strain preview | **partial** - uses `shiftHours`, not worked hours (WS-10) | `safety-system.ts:60-65` | source-verified |

## Trace

1. **Scheduling.** `set_worker_schedule` validates `timeOffDays` 0-60, housing `provided|none`, shift `(0,12]`, worker existence, then writes the worker row and optionally the reliability seam's `escalationContact` (`labor.ts:965-1055`).
2. **Rest.** `rest_worker` computes `restNights = max(1, ceil((fatigue - 89) / 12))` and raises `timeOffDays` (`labor.ts:846-863`); while time off remains, `workerAvailable` is false and dispatch/duty skip the hand (`labor.ts:465-476`).
3. **Night fatigue.** `updateWorkerDay` adds `5*(hours-8)` capped at 100 fatigue and accrues pay; the Night pass applies `NIGHT_FATIGUE_RECOVERY_POINTS` (12) through `nightFatigueAfterRecovery`, plus a night-work exposure debit (`labor-system.ts:743-768`; `labor.ts:171-191`).
4. **Heat.** At Night the injury roll reads `weatherForStateRead(...).tMaxC` and multiplies the base hazard by `heatInjuryFactor` (`1 + max(0, tMax - 32)*0.08`). There is no shade/water/cooling tool: heat is mitigated only by reducing worked hours, PPE and certification.
5. **Ergonomics.** `rollInjury` is eligible at >= 6 h; the ergonomic draw uses `ergonomicInjuryRate(hoursWorked, fatigue, ppeFactor, certified)`, capped at 0.002. The incident draw (>= 8 h) uses `safetyIncidentRate(certified, 0.0002, fatigue, ppeFactor) * heatFactor`.
6. **Severity and comp.** `serious = !certified && fatigue > 60`; a serious injury lasts 4 days and feeds a major comp claim, otherwise 2 days/minor (`labor-system.ts:271,286-290,314-316,866-877`).
7. **Recovery.** Injury `daysRemaining` decrements each Night and clears at zero (`labor-system.ts:727-742`).

## Notes

- `set_worker_schedule`'s provider schema admits only `worker_id` and `escalation_contact`, so a model that follows the published schema cannot change shift length, book time off or set housing - the entire scheduling lever is dispatched through a schema that does not declare it.
- The strain readout in `get_safety_status` projects from `shiftHours`, so crew rotation (which lowers actual hours) is invisible in the status even though it lowers the Night roll.

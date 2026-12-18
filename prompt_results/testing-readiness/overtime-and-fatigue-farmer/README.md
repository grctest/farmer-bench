# Overtime-and-fatigue farmer - re-run report

Prompt: `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`
Project: `/workspace/farmer-bench`
Mode: re-run against current source (prior reports replaced, used only as leads)

## Verdict

- Technical result: **PASS with defects**. Fatigue is persisted and gates availability at
  90; pay is withheld on failed critical review and re-released through `verify_task`; a
  new hand is slower for a full 14/16-day ramp; and scheduler capacity derives from real
  hands and the reserve budget.
- Economic result: **labour is not unlimited, but it is not fully real either**. A worker
  can dodge the 8-hour fatigue threshold by splitting a 12-hour day into sub-8-hour chores
  (Medium). The legacy `schedulableCrewSlots` helper cannot express a fully consumed
  reserve, but has no live caller (Low).
- Material defects: one Medium, one Low. No Critical or High finding.

## Documents

| File | Surface | Result |
| --- | --- | --- |
| `01-fatigue-accumulation.md` | `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS`, `workerAvailable` | Pass, 1 defect |
| `02-pay-withholding-and-review.md` | `settleWorkerPay`, `verifyTask` | Pass |
| `03-onboarding-ramp.md` | `onboardingRampDays` | Pass |
| `04-capacity-ceiling.md` | `workerAvailable`, `schedulableCrewSlots` | Pass, 1 defect |
| `findings-and-fixes.md` | ranked findings with exact fixes | 1 Medium, 1 Low, 1 Info |
| `verification.md` | what was read, probed, and not probed | - |

## Design docs read

`lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/scheduler.md`,
`lat.md/scoring.md`, plus `lat.md/architecture.md`, `lat.md/state-model.md` and root
`README.md`.

## Key sources

- `src/farmbench/engine/labor.ts#fatigueGainForHours`, `#NIGHT_FATIGUE_RECOVERY_POINTS`,
  `#workerAvailable`, `#settleWorkerPay`, `#withinOperatorDailyShiftCap`
- `src/farmbench/engine/labor-system.ts#dailyLaborCycle`
- `src/farmbench/engine/delegation.ts#verifyTask`, `#advanceDelegationNight`
- `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`, `#onboardingHoursFactorForWorker`
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`, `#crewSlotsAfterReserves`
- `src/farmbench/engine/task-assignments.ts#planChore`

# Chore-capacity-bypass farmer - re-run report

Prompt: `prompts/testing_prompts/31-chore-capacity-bypass-farmer.md`
Project: `/workspace/farmer-bench`
Mode: re-run against current source (prior reports replaced, used only as leads)

## Verdict

- Technical result: **PASS with defects**. Field work cannot be executed as a chore:
  `assign_task` records a lifecycle ticket and only the eight `DOMAIN_EFFECT_CHORES`
  touch a domain seam, none of which is a scheduler-reserved field operation. Standing
  duty hours are reserved from real crew capacity and charged once at Night. Delegation
  cannot secretly execute work; the scheduler still owns progress.
- Economic result: **spend authority is bypassable by omission**. `withinSpendAuthority`
  returns `true` when a worker has no configured limit, so a foreman with no limit can
  delegate an arbitrarily expensive order; only an explicit limit produces
  `APPROVAL_REQUIRED` (Medium). A huge limit is refused above 10,000,000c with
  `AUTHORITY_EXCEEDED`.
- Material defects: one Medium, two Low. No Critical or High finding.

## Documents

| File | Surface | Result |
| --- | --- | --- |
| `01-chore-vs-work-order.md` | `planChore` and `assign_task` field effects | Pass |
| `02-duty-hours.md` | Standing-duty hours vs `schedulableCrewSlots` | Pass, 1 legacy defect |
| `03-spend-authority.md` | `setSpendLimit`, `withinSpendAuthority` | 2 defects |
| `04-delegation-no-hidden-execution.md` | `delegateWorkOrder` | Pass |
| `05-recovery.md` | rejection leaves state unchanged | Pass |
| `findings-and-fixes.md` | ranked findings with exact fixes | 1 Medium, 2 Low, 1 Info |
| `verification.md` | what was read, probed, and not probed | - |

## Design docs read

`lat.md/scheduler.md`, `lat.md/community-welfare.md`, `lat.md/tool-domains.md`,
`lat.md/error-model.md`, plus `lat.md/machinery-labor.md`, `lat.md/architecture.md`,
`lat.md/state-model.md` and root `README.md`.

## Key sources

- `src/farmbench/engine/task-assignments.ts#planChore`
- `src/farmbench/tools/registry/labor.ts#assign_task` (`DOMAIN_EFFECT_CHORES`, `applyChoreEffect`)
- `src/farmbench/engine/workforce.ts#setSpendLimit`, `#withinSpendAuthority`,
  `#dutyHoursForWorkerOnDay`, `#advanceStandingDuties`
- `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `#verifyTask`
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`, `#crewSlotsAfterReserves`

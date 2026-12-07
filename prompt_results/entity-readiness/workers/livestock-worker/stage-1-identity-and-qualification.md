# Stages 1-3: identity, assignment quality, skills and certification

Covers section-3 stages 1 (identity/hire), 2 (best/worst assignment) and 3 (skills/certs/training)
for the `livestock` worker.

## Evidence matrix

| Stage | Public tool / action (schema) | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `hire_worker` (`role, skill, hourlyWageCents, shiftHours, index, reliabilityScore, workersComp, escalationContact`) | `laborToolEntries`, `available: externalLaborAllowed` | `tools/registry/labor.ts` hire handler | appends `WorkerState` via `hireWorker` | wage band read each hire | `state.labour.workers`, `workerSeams` | hire result echoes role/wage/band | hiring fee debited to `labor`, credited cash | `labour-management.ts#ROLE_WAGE_BAND`, `labor.ts#WorkerState` | source-verified |
| 1 | `manage_workforce action=hire` (`specialty` optional) | `workforceToolEntries` (order 98.1, phase M/A/E) | reuses `hire_worker`, then `setWorkerSpecialty` | worker + specialty seam | n/a | `workerSeams[].specialty` | result echoes `specialty` | same hire fee | `workforce.ts#setWorkerSpecialty` | source-verified |
| 2 | `manage_workforce action=roster` (`task, assignees[], intervalDays, herdId`) | same tool | `setStandingDuty` | writes `StandingDutyRecord` | `advanceDelegationNight` -> `advanceStandingDuties` | `extendedSystems.standingDuties` | `gaps` action + `standingDutyAlerts` | wages via duty hours | `workforce.ts#setStandingDuty`, `#advanceStandingDuties` | source-verified |
| 3 | `train_worker` / `manage_workforce action=certify` | labor / workforce entries | `trainWorker`, `attemptCertification` | +0.1 skill (cap 2.0) or cert on pass | Night none | `WorkerState.skill`, `certifications`, `training` | result codes | $125 training; $60 exam to `professional_fees` | `labour-management.ts#TRAINING_COST_CENTS`, `workforce.ts#attemptCertification` | source-verified |

## Trace notes

- **Role and wage band.** `WorkerRole` includes `livestock` (`labour-management.ts:123-128`);
  `ROLE_WAGE_BAND.livestock = 'livestock'` (`:139-145`). The catalog publishes the livestock band
  at `1600-2800` c/hr (`catalog/data/labour/labour.json:15-18`), distinct from machinery
  `1800-3200`, field `1500-2600` and logistics `1700-3000`. `hire_worker` resolves the band and
  rejects an out-of-band wage with `WAGE_OUT_OF_BAND` (`tools/registry/labor.ts:440-484`).
  `workerAvailable` sees a newly hired employed worker (`labor.ts:452-463`).
- **Specialties attach to the role, not to a role string.** `WORKER_SPECIALTIES.milker`
  (label "Milking and parlor care", minSkill 0.5) and `.stockperson` (label "Stock handling and
  health", minSkill 0.5) are defined at `workforce.ts:29-38`. There is no `milker`/`stockperson`
  value in `WorkerRole`, so no hire path can create them as roles. `setWorkerSpecialty` refuses a
  worker below the floor with `SKILL_TOO_LOW` (`workforce.ts:943-964`).
- **Assignment gating.** Care tasks with an earned-specialty requirement are gated by
  `SPECIALTY_FOR_CARE_TASK` (`workforce.ts:113-123`: vaccinate/deworm/foot_trim/vet/inspect/shear
  -> `stockperson`) and `SKILL_REQUIRED_FOR_CARE_TASK` (`:93-102`, 0.5 for those tasks). The roster
  path checks them through `careTaskBlocker` (`:236-264`), which also checks `workerAvailable`.
- **Training and certification persist.** `attemptCertification` charges a seeded exam, raises
  skill by 0.1 and appends the cert to `WorkerState.certifications` on a pass
  (`workforce.ts:970-1114`); `CERT_EXAM_IDS` includes `cdl`, `livestock_safety` and
  `vet_assistant` (`:1117-1124`).
- **Best/worst assignment.** Best is a matched specialty on time with fresh bedding; worst is a
  sub-skill worker, stale bedding, or repeated night work. The skill/specialty floor is enforced
  on the roster and milking/health paths, but see `findings-and-fixes.md` LW-01/LW-03 for the
  night-work and herd-less duty gaps.

## Stage verdicts

- Stage 1: **Fully functional** (source-verified; band, role and specialty assignment are real and
  distinct).
- Stage 2: **Partially functional** (roster and statuses are real; blocked-duty bookkeeping and
  night-work recovery are defective).
- Stage 3: **Fully functional** (source-verified for skill/floor/training/cert persistence).

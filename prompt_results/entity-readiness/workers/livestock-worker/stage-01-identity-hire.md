# Stage 1 - Identity, role string and how the agent hires it

Stage verdict: **Fully functional** technically (Low-severity drift only).

The role string is exactly `livestock`, it resolves to the `livestock` wage band, and a hire
creates a normal `WorkerState`. `milker` and `stockperson` are specialties, never role strings.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Role vocabulary | `WorkerRole` union `operator \| field \| livestock \| logistics \| foreman` - [[src/farmbench/engine/labour-management.ts#WorkerRole]] (lines 124-130). |
| Band mapping | `ROLE_WAGE_BAND.livestock: 'livestock'` - [[src/farmbench/engine/labour-management.ts#ROLE_WAGE_BAND]] (139-145); `operator` maps to `machinery`. |
| Band values | livestock `1600-2800`; field `1500-2600`; machinery `1800-3200`; logistics `1700-3000` - [[src/farmbench/catalog/data/labour/labour.json]] (lines 3-24). Four distinct bands. |
| Hire accepts the role | `validRoles = ['operator','field','livestock','logistics','foreman']` - `hire_worker` in [[src/farmbench/tools/registry/labor.ts#hire_worker]] (349-357). |
| Band lookup | `bandKey = ROLE_WAGE_BAND[role] ?? role`, then `bands.find(skill === bandKey)`; missing catalog returns `CATALOG_REQUIRED` (438-456). |
| Wage validation | `WAGE_OUT_OF_BAND` when `wage < min \|\| wage > max` (487-496); market ask is clamped into the band first (461-476). |
| WorkerState creation | `{ id, role, skill, hourlyWageCents, shiftHours, fatigue: 0, employed: true, morale: 75, ... }` (632-651); `hireWorker` appends it (labour-management.ts:18-23). |
| Availability | [[src/farmbench/engine/labor.ts#workerAvailable]] (470-484): employed, no injury/illness, no time off, fatigue < 90, hours <= shift x 1.5 - a fresh hire passes. |
| Specialties are not roles | `milker`/`stockperson` are absent from `validRoles`; they are keys of [[src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES]] (39-48) with `minSkill: 0.5`. |
| Specialty assignment | [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] (959-980) requires employed and `skill >= minSkill` (`SKILL_TOO_LOW` otherwise). |

## Where minSkill 0.5 is actually enforced

- `milker`: [[src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION]] maps `milking` to
  `milker`, and `operatorQualifiedForOperation` re-checks `WORKER_SPECIALTIES[required].minSkill`
  (339-372); the parlor collect path additionally filters `specialty === 'milker'` and
  `skill >= minSkill` (registry-livestock.ts:1347-1362).
- `stockperson`: it is **not** in `SPECIALTY_FOR_OPERATION`. Its real gates are
  [[src/farmbench/engine/workforce.ts#SPECIALTY_FOR_CARE_TASK]] (123-134, used by standing duties
  and `husbandry_task`) and [[src/farmbench/engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS]]
  (450-465, hard-enforced for `stockperson` in `planChore` at 991-1009).

## Findings

- **LW-05 (Medium)** - the role string carries no livestock capability; specialty assignment is
  role-free, so a `field`-band hand can do every livestock chore. See findings-and-fixes.md.
- **LW-06 (Low)** - the hire-market pool is role-agnostic; the same candidate ask is clamped into
  whichever role band is hired.
- **LW-07 (Low)** - the band is a hire-time gate only; `pay_bonus` raises can exceed it.

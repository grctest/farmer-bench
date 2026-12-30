# Stage 1 — Identity, hiring and discovery

**Status: Partially functional** (source-verified only; no runtime probe).

The `flower_cutter` specialty, the hiring path and the persisted `WorkerState`
exist. The specialty cannot be used to qualify a worker for a flower cut because
no work-order operation maps to it (see Stage 2), and the crew cannot be
discovered as "qualified for cut_flowers" in the observation.

## Evidence matrix

| Requirement | Public tool / action | Schema / registration | Handler / engine | State | Observation | Evidence |
|---|---|---|---|---|---|---|
| Cut specialty published | — | `WORKER_SPECIALTIES.flower_cutter = { minSkill: 0.6 }` | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | `workerSeams[].specialty` | `crewReadiness[].specialty` | source-verified |
| Specialty assignable | `manage_workforce` action `specialty` | `specialty` string arg | `setWorkerSpecialty` → `WORKER_SPECIALTIES` floor | `workerSeams[].specialty` | `get_worker_status`, `crewReadiness` | source-verified |
| Hire candidate | `hire_worker` | role/skill/wage/candidate index | `hireMarketCandidate` / `hireWorker` in `src/farmbench/engine/labour-management.ts` | `labour.workers` | `get_hire_market` | source-verified |
| Hire in one action with specialty | `manage_workforce` action `hire` | `specialty` arg | `laborToolEntries` hire handler + `setWorkerSpecialty` rollback on reject | `labour.workers` + seam | `crewReadiness` | source-verified |
| Persisted wage/hours/fatigue/certs/PPE | — | — | `WorkerState` (`hourlyWageCents`, `shiftHours`, `fatigue`, `certifications`, `payAccruedCents`) | `labour.workers[]` | `crewReadiness` | source-verified |
| Skill / wage cannot be forged | `hire_worker` | `hourlyWageCents` clamped to catalog wage band, `skill` 0.3–2.0 | `clampToBand` in `tools/registry/labor.ts` | persisted | read back | source-verified |
| Crew PPE discoverable | `buy_ppe`, `get_labour_compliance_status` | `ppeId`/`quantity` | `PPE_PROFILES`, `usablePPEQuantity` | `labourCompliance.ppe` | `crewReadiness.ppeStocked/ppeFactor` | source-verified |

## Trace

1. `TOOL_REGISTRY` exposes `hire_worker` (name `hire_worker`), `get_hire_market`,
   `manage_workforce` (`hire`, `specialty`, `status`, `certify`, ...). No
   duplicate registrations of the hiring tool names were found.
2. `hireMarketCandidate(seed, seasonPhase, weekIndex, slot)` draws skill and
   wage ask from the seeded `labor.market` stream; the caller may override the
   wage only inside the catalog `wage_bands` (`clampToBand`), and skill only
   inside `0.3–2.0`.
3. `workerSkillFactor(state, workerId)` in `src/farmbench/engine/workforce.ts`
   returns `0.9 + performance*0.1 + skillBonus` times a fatigue debit; `skillBonus`
   is `min(0.1, max(0, skill-0.5)*0.1)`.
4. `specialty` is stored on the worker seam, not on `WorkerState`, so it is
   persisted with the state and survives ticks.

## Gap

- `SPECIALTY_FOR_OPERATION` cannot reference `flower_cutter` because there is no
  `cut_flowers` work-order operation (`WORK_ORDER_OPERATIONS`), and the flower
  harvest books `operation: 'harvest'`. Consequence: `hire_worker` +
  `specialty: flower_cutter` is a dead end for the actual harvest work order.
  See Stage 2 and FCC-01.
- The machine still needs a flower-scoped cutter implement
  (`machineCapabilityVerdict` on `harvest` with `crop_scope` including the crop),
  separate from the crew specialisation; the two concepts are not joined.

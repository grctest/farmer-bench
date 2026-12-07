# Flower cutting crew stages 1-3: hiring, qualification, availability

## Stage 1 - Identity, hiring and discovery

| Item | Evidence | Class |
| --- | --- | --- |
| `WORKER_SPECIALTIES.flower_cutter` exists (minSkill 0.6) | `src/farmbench/engine/workforce.ts:34` | source-verified |
| Parallel `FLOWER_CUT_SPECIALTY` constant | `src/farmbench/engine/labor.ts:13` | source-verified |
| Hired worker is a real `WorkerState` (wage, shift, fatigue, certs, injury, illness) | `src/farmbench/engine/labor.ts:80` | source-verified |
| `workerSkillFactor` reads persisted skill/performance/fatigue | `src/farmbench/engine/workforce.ts:1127` | source-verified |
| Hire entry points re-exported by workforce registry | `src/farmbench/tools/registry/workforce.ts:16` | source-verified |

Verdict: **fully functional**. The specialty exists and a hired hand carries persisted wage, hours, fatigue and certification fields. (The prompt's "no specialty exists" claim is stale.)

## Stage 2 - Qualification for a flower cut

| Item | Evidence | Class |
| --- | --- | --- |
| `SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'` | `src/farmbench/engine/scheduler/index.ts:258` | source-verified |
| `WORK_ORDER_OPERATIONS` includes `cut_flowers` | `src/farmbench/engine/scheduler/work-orders.ts:93` | source-verified |
| `operatorQualifiedForOperation` enforces the mapped specialty | `src/farmbench/engine/scheduler/index.ts:344` | source-verified |
| Actual flower harvest order is created with operation `harvest` | `src/farmbench/tools/registry-work-order-harvest.ts:577` | source-verified |
| `harvest` maps to `machine_operator`, not `flower_cutter` | `src/farmbench/engine/scheduler/index.ts:248` | source-verified |
| No work order is ever created with operation `cut_flowers` | `rg "'cut_flowers'" src` (only catalog/type rows) | source-verified |

**This is the core wiring gap.** The `cut_flowers -> flower_cutter` mapping is dead on the live path: the real flower harvest is a `harvest` order, which requires `machine_operator`. A `flower_cutter`-specialized hand is actively rejected for `harvest`, while a `machine_operator` with no cutting specialty can bind (subject only to the equipment cutter gate in `src/farmbench/engine/scheduler/machine-capability.ts:886`). Verdict: **partially functional** (FCC-01).

## Stage 3 - Availability, no-shows and reliability

| Item | Evidence | Class |
| --- | --- | --- |
| `workerAvailable` gates binding | `src/farmbench/engine/scheduler/index.ts:312` | source-verified |
| `noShowProbFor` / `reliabilityScoreFor` from task assignments | `src/farmbench/engine/task-assignments.ts` (imported by workforce) | source-verified |
| `workerWithinDailyShiftCap` bounds the day | `src/farmbench/engine/scheduler/index.ts:316` | source-verified |
| Queued hand-harvest order exposes `activate_work_order` | `src/farmbench/tools/registry-work-order-harvest.ts:600` | source-verified |

A blocked order queues with an actionable activation path (`HAND_HARVEST_CREW_REQUIRED`). Verdict: **fully functional**.

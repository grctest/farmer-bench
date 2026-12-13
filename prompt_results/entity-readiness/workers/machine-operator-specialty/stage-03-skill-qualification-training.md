# Stage 3 - Skill, qualification and training

Stage verdict: **Fully functional** technically.

Every mapped machine operation requires the `machine_operator` specialty and its 0.6 skill floor, no other specialty covers those operations, training raises skill, and no spray/WPS certificate gate is imposed on machinery work.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Operation map | [[src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION]] (249-271): till, plant, fertilize, harvest, haul, transport_machine, roll, mulch, stone_pick, bale_straw, mow/rake/bale_forage, irrigate_run, construct -> `machine_operator`. |
| Enforcement | [[src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation]] (287-415): required specialty equality (339-353), then `worker.skill >= WORKER_SPECIALTIES[required].minSkill` (354-366). |
| Activation parity | `activateOperationWorkOrder` calls the same predicate (registry-work-order-activation.ts:456-490) - activation and dispatch cannot disagree.
| No false cert gate | The spray/WPS branch is `operation === 'spray'` only (scheduler/index.ts:373-382); haul/transport uses the CDL gate, not a spray cert.
| Training | `trainWorker` +0.1 capped at 2 (labour-management.ts:514-541); exams +0.1 (workforce.ts:1100-1146).
| Skill in outcome | `workerSkillFactor` scales harvest settlement (crop-completion-harvest.ts:1263) - MO-01 notes it does not scale breakdown. |

## Findings

- **MO-01 (Low)** - skill reduces settled value but not breakdown or wear probability.

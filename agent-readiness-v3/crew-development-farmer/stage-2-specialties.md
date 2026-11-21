# Stage 2 — Specialties

The agent assigns one of a closed set of production specialties to a worker whose skill meets that specialty's floor, expecting the assignment to change the work that hand performs.

## Intended behavior

`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` states that `WORKER_SPECIALTIES` publishes closed specialties with skill floors and that `setWorkerSpecialty` assigns them through the worker seam. `src/farmbench/engine/state/foundation-seams.ts:338` documents the seam field as "Production specialty earned by training; gates skill-sensitive care." The persona's whole edge is that putting the right specialist on the right job raises output quality.

## What works now

- `WORKER_SPECIALTIES` (`src/farmbench/engine/workforce.ts:27-32`) is a closed four-item vocabulary — `milker` (min 0.5), `stockperson` (0.5), `machine_operator` (0.6), `spray_hand` (0.6). `isWorkerSpecialtyId` (`:38-40`) validates against it, and `assertStandingDutiesState` (`src/farmbench/engine/state/invariants-extra.ts:1120-1122`) rejects an unknown seam specialty every tick.
- `setWorkerSpecialty` (`workforce.ts:378-396`) checks the worker exists, the id is closed, and `worker.skill >= minSkill`; a low-skill hand is rejected with `SKILL_TOO_LOW`. The `manage_workforce action=specialty` tool (`src/farmbench/tools/registry/workforce.ts:127-148`) exposes this and returns `minSkill`. Seed-1 probe: `machine_operator` assigned to skill-0.9 W-1 (OK, minSkill 0.6); `milker` assigned to skill-0.7 W-2 (OK, minSkill 0.5); the seam then carried `"specialty":"machine_operator"`.

## What is broken or missing now

- **CD-1 (High): the assignment is inert.** A whole-tree search shows `specialty` is read only by the invariant (`invariants-extra.ts:1120`) and echoed back by the tool (`workforce.ts:registry:137-141`). No production path consults it:
  - `workerSkillFactor` (`workforce.ts:511-522`) uses only `worker.skill` and `seam.performanceScore`.
  - `gradeTaskWork` (`src/farmbench/engine/task-assignments.ts:450-467`) uses skill, reliability, supervision, instruction vagueness and performance — not specialty.
  - `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:180-221`) gates spray/haul on certificates and skill, not the `spray_hand`/`machine_operator` specialty.
  - The readiness view (`observe.ts:768-788`) omits it.
  The foundation-seams comment claiming the field "gates skill-sensitive care" is therefore false in current code. An agent that spends social capital and exam fees building specialties gets **zero mechanical return** on the specialty label itself (skill and certs still matter — they are the only live levers).
- There is no way to *earn* a specialty through training; `trainWorker` (`src/farmbench/engine/labour-management.ts:464`) raises raw skill but never sets `seam.specialty`, despite the field's "earned by training" description.

## Exact fixes

1. Make the specialty matter in `workerSkillFactor` (`workforce.ts:511-522`): read `seam.specialty` and apply a bounded match bonus/penalty when the operator's specialty matches the operation (e.g. pass the operation into the helper from `crop-completion.ts:960` and `labor.ts:797`, or add a `specialtyFactor(state, workerId, task)` helper used by both). This converts the assignment into a real settlement effect.
2. Gate skill-sensitive care in `gradeTaskWork`/`planChore` (`task-assignments.ts:450-467,684-760`) on `seam.specialty` for the relevant task (e.g. milker for milk/feed duties), so "the right hands do the right work" is enforced.
3. In `attemptCertification`/`trainWorker` success paths, set `seam.specialty` when a certification maps to a specialty (`workforce.ts:451-499`, `labour-management.ts:464`), matching the "earned by training" contract, and add a regression test that a matching specialty raises the settled value factor.
4. Expose `specialty` in observation (see stage 1 fix 1).

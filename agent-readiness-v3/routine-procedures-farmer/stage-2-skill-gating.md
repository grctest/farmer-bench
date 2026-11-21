# Stage 2 — Skill gating

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Routine procedures` says `applyRoutineProcedure` "gates on operator skill and cash". `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` says `WORKER_SPECIALTIES` and `attemptCertification` are the real skill sources, and `workerSkillFactor` prices assigned-operator skill. `lat.md/community-welfare.md#Owner work capacity` says owner capability/certification status is published and hazardous work is exposed. The intended agent loop is: find a skilled operator (hire/train/certify), pay the fee, avoid under-skilled attempts.

## What works now

- The engine-level gate is correctly implemented: `applyRoutineProcedure` returns `SKILL_TOO_LOW` when `operatorSkill < procedure.minSkill` (`src/farmbench/engine/routine-husbandry.ts:119-121`). Floors are dehorn 0.6, castrate 0.5, tag 0.3, hoof trim 0.6, dental 0.7 (`:16-70`).
- The tool layer wires an operator id to a real worker: `routineProcedureHusbandry` looks up `state.labour.workers` by `operatorId` and passes that worker's `skill` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1243-1256`).
- Seed-1 probe: `manage_livestock {action:'dental', skill:0.2}` returned `SKILL_TOO_LOW` and posted no ledger entry; `skill:0.9` succeeded.
- `attemptCertification` is real: a paid seeded exam charges a ledger fee and raises worker skill by 0.1 (`src/farmbench/engine/workforce.ts:402+`); probe raised W-1 from skill 1.0 to 1.1 and granted `equipment_training`.
- `setWorkerSpecialty` (stockperson, minSkill 0.5) is a real state seam action through `manage_workforce action=specialty` (`src/farmbench/tools/registry/workforce.ts:127-147`).

## What is broken / missing now

- **The caller owns the skill number.** `const skill = numberArg(input, 'skill', worker?.skill ?? 1)` (`registry-livestock-husbandry.ts:1248`) means an agent can pass `skill: 0.9` regardless of the named operator's actual skill. The gate can be satisfied by assertion, not by hiring/training. This defeats the strategy's entire edge.
- **Default skill is a free pass.** With no `operatorId` and no `skill`, `skill` defaults to `1`, above every floor including dental 0.7. Probe: `manage_livestock {action:'dehorn'}` with no operator succeeded and posted $220.
- **Default hires are already max-skill.** `hire_worker {}` returned W-1 with `skill: 1` and a basic `operator` role; `get_hire_market` shows most candidates at 0.62-0.98. There is no economically meaningful skill gap to close, so training/certification is optional for procedures.
- **Specialty and certificates do not gate procedures.** `routineProcedureHusbandry` never reads `workerSeams.specialty` or `worker.certifications`; `stockperson` (`src/farmbench/engine/workforce.ts:27`) and `attemptCertification` are decorative for this tech tree. Hazardous dehorn/castrate have no extra certificate requirement.
- **No pre-attempt skill-gap surfacing** (see stage 1): the agent is not told that a chosen operator is under-skilled until it gets a bare `SKILL_TOO_LOW` rejection.

## Exact fixes

1. In `routineProcedureHusbandry` (`registry-livestock-husbandry.ts:1243-1256`), stop trusting `input.skill`: if `operatorId` is supplied, use only `worker.skill`; if no operator is supplied, use a named owner-skill constant from state (e.g. `state.owner?.skill ?? 0.5`) so an unassisted attempt can fail. Remove `skill` from `COMMON_TOOL_ARG_KEYS`/broad validation if it is not meant to be caller-set (F8).
2. For dangerous procedures (`dehorn`, `castrate`), additionally require the operator's worker seam `specialty === 'stockperson'` or a named safety certificate; return a `CERT_REQUIRED`/`SPECIALTY_REQUIRED` code naming `manage_workforce action=specialty|certify` as the enabling tool.
3. Derive effective skill from `workerSkillFactor` (`src/farmbench/engine/workforce.ts:511`) or a new `procedureSkill(state, workerId)` helper so fatigue/performance affect the gate, not a raw static number.
4. Make hire-market skill distribution matter: lower the default no-arg hire skill or require `skill`/candidate selection in `hire_worker`, so a technician must deliberately select and keep a skilled stockperson.
5. Publish an operator recommendation and skill gap in `routineProcedureAlerts` (stage 1 fix) so the agent sees the gap before spending a round on a rejected attempt.
6. Add regression tests: (a) caller `skill` override ignored, (b) `operatorId` of a low-skill worker yields `SKILL_TOO_LOW`, (c) stockperson/certificate gate on dehorn, (d) no-operator default cannot clear dental.

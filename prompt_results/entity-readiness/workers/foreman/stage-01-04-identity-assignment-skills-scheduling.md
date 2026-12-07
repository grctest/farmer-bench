# Foreman stages 1–4: identity, assignment, skills, scheduling

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 1 — Identity, role string and how the agent reaches the role

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Hire role `foreman` accepted | `hire_worker` valid roles (`tools/registry/labor.ts:340-354`) | source-verified |
| Foreman wage band | `ROLE_WAGE_BAND.foreman = 'machinery'` (`engine/labour-management.ts:139-145`) | source-verified |
| Promotion from hand | `promote_worker` rewrites `role: 'foreman'` (`registry/labor.ts:739-784`) | source-verified |
| Owner remains root | `ORG_OWNER_ID`, `orgChart` (`engine/delegation.ts:32,108-127`) | source-verified |
| Foreman is a distinct node | `orgChart` loops employed workers (`delegation.ts:117-125`) | source-verified |
| Span = 5 | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:38`), `spanFor` (`:88-91`) | source-verified |
| Cannot become owner | `promote_worker` rejects `W-owner`; `hire_worker` reserves id (`registry/labor.ts:323-329,748-754`) | source-verified |
| Live working capacity | `workerAvailable` (`engine/labor.ts:451-463`) | source-verified |

Both hire and promotion mutate `WorkerState` in `labour.workers`. A foreman cannot be fired into a
non-existent state: resignation sets `employed=false` and wages remain payable
(`labor-system.ts:856-888`). No path creates a second owner.

**Verdict: fully functional.**

## Stage 2 — Best and worst assignment and working conditions

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Chore allowlist | `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:506-516`), `foremanCanAssign` (`:519-521`) | source-verified |
| Allowlist enforced in `assign_task` | `registry/labor.ts:1175-1181` → `FOREMAN_NOT_AUTHORISED` | source-verified |
| Blocked operations | `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` (`delegation.ts:524`), `foremanCanAssignOrder` (`:532-534`) | source-verified |
| Blocklist in `delegate_work_order` | `delegation.ts:704-706` → `FOREMAN_NOT_AUTHORISED` | source-verified |
| Blocklist in scheduler qualification | `scheduler/index.ts:306-308` | source-verified |
| Hours/fatigue apply | `updateWorkerDay` / `dailyLaborCycle` (`labor-system.ts`) | source-verified |

The allowlist covers exactly `water_round, water_rounds, records_filing, parts_run,
forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check`. Blocked
spray/harvest assignments are rejected with a specific code in both the delegation handler and
the scheduler. **Caveat (FOR-02):** the allowlist only applies when the caller passes a foreman
`managerId`; it defaults to `ORG_OWNER_ID`, so a caller that omits it is treated as the owner.

**Verdict: functional** with a caller-authority caveat.

## Stage 3 — Skills, certifications and training

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Specialty floors | `WORKER_SPECIALTIES` (`engine/workforce.ts:29-35`) | source-verified |
| Skill factor | `workerSkillFactor` (`workforce.ts:1127-1146`) | source-verified |
| Training raises skill | `trainWorker` (`labour-management.ts:514-541`) | source-verified |
| Certs only by exam | `attemptCertification`/`CERT_EXAM_IDS` (`workforce.ts:970-1124`) | source-verified |
| Spray certs can't bypass blocklist | scheduler blocklist precedes cert checks (`scheduler/index.ts:306-308` vs `:370-375`) | source-verified |

Earning sprayer/wps certs does not let a foreman take spray/harvest: the role blocklist is checked
first in `operatorQualifiedForOperation`. Specialty floors are visible through `WORKER_SPECIALTIES`
and gate assignments at binding.

**Verdict: fully functional.**

## Stage 4 — Scheduling, capacity and fatigue

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Foreman hours in capacity | `capacityResourcesForState` crew = `1 + employed` (`capacity.ts:326-389`) | source-verified |
| Skill scales assigned work | `workerSkillFactor` in `assign_task` (`registry/labor.ts:1225`) | source-verified |
| Fatigue accrual | `updateWorkerDay`/`dailyLaborCycle` (`labor-system.ts:133-165,749-753`) | source-verified |
| Nightly recovery | `nightFatigueAfterRecovery` (`labor-system.ts:99-109`) | source-verified |
| Span cap in org chart | `assertOrgHierarchy` (`delegation.ts:145-180`) | source-verified |
| Task-kind binding specs | `TASK_KIND_SPECS` (`task-assignments.ts:59-169`) | source-verified |

A fatigued foreman (`fatigue >= 90`) is rejected as a supervisor via `supervisorAvailable` →
`MANAGER_EXHAUSTED` on `assign_report` (`delegation.ts:68-74,196-198`), so they cannot silently
take more direct reports. Span is checked in `assignReport` and validated by
`assertOrgHierarchy`.

**Verdict: fully functional.**

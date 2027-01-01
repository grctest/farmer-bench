# Stage 2 — Skill gating

> **Pre-remediation audit snapshot (2026-12-29).** Current status: all open findings are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The evidence below is preserved as the original audit.

Question: are operator skill, stockperson specialty, livestock-safety
certification and under-skilled rejection recovery state-derived and reachable?

## Evidence matrix

| Gate | Result | Evidence class | Where |
|---|---|---|---|
| Exposed | yes | `source-verified` | `manage_livestock`, `manage_workforce`, `train_worker`, `hire_worker` registered and provider-visible |
| Reachable | yes | `source-verified` | Open farm has owner (skill 1) and can hire ($50) or buy a herd |
| Executed | yes (source) | `source-verified` | `routineOperatorSkill` reads state; handler ignores caller `skill` |
| Effective | yes | `source-verified` | Low-skill and unqualified gates refuse before any cash moves |
| Observable/recoverable | partial | `source-verified` | `SKILL_TOO_LOW` names `train_worker`; `OPERATOR_NOT_QUALIFIED` names `manage_workforce`; availability gap RP-06 |
| Durable | yes | `source-verified` | Skill/cert/specialty persist on worker seam |

## Trace

- State-derived skill
  - `routineOperatorSkill(state, operatorId)`
    (`src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill`) returns
    `OWNER_ROUTINE_SKILL` (`1`) for an empty id or `ORG_OWNER_ID`; otherwise the
    matched `WorkerState.skill` from `state.labour.workers`; unknown id → `0`.
  - The handler calls it at
    `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
    (`routineProcedureHusbandry`, line 1451) and passes the result to
    `applyRoutineProcedure`, which compares it against
    `ROUTINE_PROCEDURES[action].minSkill` (thresholds: `tag_id` 0.3, `castrate`
    0.5, `dehorn` 0.6, `hoof_trim` 0.6, `dental` 0.7, `pen_cleaning` 0.3). Below
    the floor it returns `SKILL_TOO_LOW` before posting anything.
  - Caller-supplied `skill` is not honoured: `fallbackArgKeysFor` filters `skill`
    out for `manage_livestock` (`src/farmbench/tools/input-schema-fallbacks.ts`),
    and the handler echoes any surviving `skill` in `ignoredArgs`.
  - Evidence: `source-verified`; committed coverage
    `tests/unit/w1-routine-skill.test.ts` — `committed-artifact`.
- Stockperson specialty and livestock-safety certification
  - `WORKER_SPECIALTIES.stockperson = { minSkill: 0.5 }`
    (`src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`).
  - `ROUTINE_HUSBANDRY_SPECIALTY = 'stockperson'`,
    `ROUTINE_SAFETY_CERTIFICATION = 'livestock_safety'`
    (`src/farmbench/engine/routine-husbandry.ts`).
  - `routineProcedureQualified(state, operatorId)` (private, line 158) exempts
    the owner/empty operator and otherwise requires either the
    `livestock_safety` certification or a worker seam with
    `specialty === 'stockperson'`. `applyRoutineProcedure` enforces it for
    `dehorn` and `castrate` only (`OPERATOR_NOT_QUALIFIED`).
  - `stockOperatorQualified` (public, line 138) is the stricter shared gate used
    by `manage_herd_work` and species chores: it additionally requires
    `workerAvailable(worker, worker.shiftHours)`.
  - `setWorkerSpecialty` (`src/farmbench/engine/workforce.ts`) refuses a
    specialty below its `minSkill` floor (`SKILL_TOO_LOW`).
  - `attemptCertification` (`src/farmbench/engine/workforce.ts#attemptCertification`)
    charges `CERT_EXAM_COST_CENTS = 6_000`, seeds a pass on the `labour.cert`
    stream with `CERT_EXAM_BASE_PASS_PROB = 0.7 * min(1, skill/0.5)`, grants the
    certificate and `+0.1` skill on pass, and stamps a 7-day retry cooldown on
    failure (`CERT_RETRY_COOLDOWN_DAYS = 7`, `MAX_CERT_ATTEMPTS = 12`).
  - `train_worker` (`src/farmbench/tools/registry/labor-training.ts`) charges
    `TRAINING_COST_CENTS = 12_500` for `+0.1` skill (cap 2.0). Passing a
    `certification` argument routes to `attemptCertification`.
  - Evidence: `source-verified`.
- Rejection recovery
  - `routineProcedureHusbandry` attaches `enablingTool: 'train_worker'` on
    `SKILL_TOO_LOW` and `enablingTool: 'manage_workforce'` on
    `OPERATOR_NOT_QUALIFIED` (lines 1471-1473). Both tools exist, and
    `manage_workforce` exposes `specialty`, `certify` and `hire`
    (`src/farmbench/tools/registry/workforce.ts#workforceToolEntries`).
  - The chain works: hire (skill ≥ 0.5) → `manage_workforce action=specialty
    specialty=stockperson`, or `train_worker` to raise skill, or
    `manage_workforce action=certify certification=livestock_safety`.
  - Evidence: `source-verified`.
- Defect — availability not checked (RP-06)
  - `routineOperatorSkill` and `routineProcedureQualified` read the worker
    record without checking `employed` or `workerAvailable`, so a fired,
    injured, ill, rested-out or time-off hand with stored skill/certificate can
    still be named as operator. `routineProcedureQualified` does not call
    `workerAvailable`, unlike `stockOperatorQualified`.
  - Evidence: `source-verified`.

## Outcome

Skill gating is **live and state-derived**; the rejection path names real
enabling tools. The gate is incomplete on operator availability (RP-06, Low).


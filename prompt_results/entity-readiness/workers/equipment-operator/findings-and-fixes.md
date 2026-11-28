# Equipment operator — findings and fixes (re-verified 2026-11-28)

Scope: only the `operator` role. Claims re-derived from current source at HEAD `b22a8a34`; evidence **source-verified** unless stated. No dispatcher probe was run. Severity follows the prompt rubric.

## OPE-01 — Low — OPEN — stale wage-band numbers in prompt

**Current source:** `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:139-145`) resolves the `operator` role string to the catalog `machinery` band (1800–3200¢/hr, `catalog/data/labour/labour.json`). The `hire_worker` handler validates against that band with `WAGE_OUT_OF_BAND` (`tools/registry/labor.ts:430-448`). The prompt's 1500¢ floor is the `field` band floor; 1500¢ for an operator is rejected. The catalog-key/role-string mismatch the prompt asks us to flag is **already handled** by `ROLE_WAGE_BAND`.
**Fix:** correct prompt/docs to 1800–3200¢ for `operator`, and cite `ROLE_WAGE_BAND` as the resolver.
**Positive regression:** an operator hire at 1800¢ is accepted and 3200¢ is the ceiling.
**Negative regression:** 1500¢ or 3300¢ returns `WAGE_OUT_OF_BAND` with unchanged state.

## OPE-04 — Low — OPEN — cold-start/calibration citation drift

**Current source:** no cold-start or overdue-calibration gate exists in `scheduler/index.ts` (direct read). The live gates are in `machinery-system.ts`: `coldStartFailureRisk` imports/calls at `:320,1727`, `calibrationOverdue` at `:810,1002,1259`, with judgement/loss effects at `:401-423,1102`. The mechanic exists; only the prompt's attribution to the scheduler is wrong.
**Fix:** cite `machinery-system.ts` symbols in the prompt/docs, or remove the scheduler claim.
**Positive regression:** a calibrated machine binds and runs without the overdue-calibration penalty.
**Negative regression:** an overdue calibration or cold start raises the published risk/penalty via `machinery-system.ts`, with a specific code in the machine tools.

## OPE-05 — Low — OPEN — private Night helper cited as public symbol

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (callers `:767,1256`); `rollInjury` is private at `:184`. The prompt cites both as public symbols to verify for Night persistence/injury.
**Fix:** cite the public `createLaborSystem` (`labor-system.ts:719`) entry point, or export the helpers deliberately.
**Positive regression:** a symbol lookup for the Night pass/injury roll resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| OPE-01 | Low | OPEN — wage-band numbers stale; mismatch handled |
| OPE-04 | Low | OPEN — calibration/cold-start attribution drift |
| OPE-05 | Low | OPEN — private helper citation |

## Previously reported, now resolved

| Prior ID | Prior claim | Resolution | Evidence |
|---|---|---|---|
| OPE-02 (High) | `hire_worker` description advertised "optional certifications like sprayer_applicator, wps_handler" while the handler rejects declared certs | **FIXED** — description now states certs must be earned through the paid exam via `manage_workforce` | `tools/registry/labor.ts:317`, commit `d65e9624` (2026-11-28) — committed-artifact; handler rejection still at `:481-497`, now consistent |
| OPE-03 (Medium) | `assign_task` called `updateWorkerDay` with `overtimeAllowed: false, overtimeMultiplier: 1`, so 1.5x overtime was not applied on that path | **FIXED** — now passes `overtimeAllowed: workerHours > worker.shiftHours` and `OWNER_OPERATOR_BANDS.overtimeMultiplier` | `tools/registry/field-work.ts:826`, commit `b22a8a34` (2026-11-28) — committed-artifact; matches Night path (`labor-system.ts:894`) and machinery-configure (`tools/registry/machinery-configure.ts:632`) |

All original operator High/Medium findings are resolved; no runtime probe was authorized, so the fixes are verified at source level only.

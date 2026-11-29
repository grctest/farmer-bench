# Equipment operator — findings and fixes (re-verified 2026-11-28)

Scope: only the `operator` role. Claims re-derived from **current source** at HEAD `b170effb`; evidence is `source-verified` unless stated. No dispatcher probe. Both prior engine-level defects remain fixed.

## OPE-01 — Low — OPEN — stale wage-band numbers in prompt

**Current source:** `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:139-145`) resolves the `operator` role string to the catalog `machinery` band (1800–3200¢/hr, `catalog/data/labour/labour.json:5-8`). `hire_worker` validates against that band with `WAGE_OUT_OF_BAND` (`tools/registry/labor.ts:431-469`). The prompt's 1500¢ floor is the `field` band; 1500¢ for an operator is rejected. The catalog-key/role-string mismatch the prompt asks to flag **is handled** by `ROLE_WAGE_BAND`.
**Fix:** correct prompt/docs to 1800–3200¢ for `operator` and cite `ROLE_WAGE_BAND` as resolver.
**Positive regression:** operator hire at 1800¢ accepted, 3200¢ is the ceiling.
**Negative regression:** 1500¢ or 3300¢ returns `WAGE_OUT_OF_BAND` with unchanged state.

## OPE-04 — Low — OPEN — cold-start/calibration citation drift

**Current source:** `scheduler/index.ts` has no cold-start/overdue-calibration gate. Live gates exist in `machinery-system.ts` (`coldStartFailureRisk` at `:320,1727`, `calibrationOverdue` at `:810,1002,1259`, loss effects `:401-423,1102`), in `machinery.ts:1307`, and now also `scheduler/machine-capability.ts:235`. The mechanic exists; only the prompt's attribution to `scheduler/index.ts` is wrong.
**Fix:** cite `machinery-system.ts` / `scheduler/machine-capability.ts` symbols, or remove the `scheduler/index.ts` claim.
**Positive regression:** a calibrated machine binds and runs without the overdue-calibration penalty.
**Negative regression:** overdue calibration or cold start raises the published risk/penalty with a specific code.

## OPE-05 — Low — OPEN — private Night/injury helpers cited as public symbols

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (callers `:767,1261`) and `rollInjury` is private at `:184`; the prompt cites both as public symbols.
**Fix:** cite `createLaborSystem` (`labor-system.ts:719`) or export the helpers deliberately.
**Positive regression:** a symbol lookup for the Night pass/injury roll resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| OPE-01 | Low | OPEN — wage-band numbers stale; mismatch handled |
| OPE-04 | Low | OPEN — calibration/cold-start attribution drift |
| OPE-05 | Low | OPEN — private helper citation |

## Previously reported, now resolved (still fixed)

| Prior ID | Prior claim | Resolution | Evidence |
|---|---|---|---|
| OPE-02 (High) | `hire_worker` advertised optional cert declarations while handler rejected them | **FIXED** — description now states certs must be earned via the paid exam | `tools/registry/labor.ts:317`; handler rejection `:481-497` — source-verified (earlier fix commit is dated evidence only) |
| OPE-03 (Medium) | `assign_task` called `updateWorkerDay` with `overtimeAllowed:false, overtimeMultiplier:1`, so 1.5× was not applied | **FIXED** — now passes `overtimeAllowed: workerHours > worker.shiftHours` and `OWNER_OPERATOR_BANDS.overtimeMultiplier` | `tools/registry/field-work.ts:826`; matches Night `labor-system.ts:894-898` — source-verified |

All original operator High/Medium findings are resolved; no runtime probe was authorized, so fixes are verified at source level only.

# Equipment operator (operator) — findings and fixes

Severity per prompt rubric. All findings are source-verified; none were runtime-probed.

## OPE-02 — High — hire description advertises a rejected argument

**Source:** `hire_worker` description says "optional certifications like sprayer_applicator, wps_handler" (src/farmbench/tools/registry/labor.ts:313-315), but the handler rejects any non-empty `certifications`/`certs` array with `VALIDATION_ERROR` and points to `manage_workforce` (:481-497).
**Fix:** change the description to say credentials must be earned through the paid exam (CERT_EXAM_IDS / attemptCertification), or introduce a priced declaration path.
**Positive regression:** an exam-earned sprayer/wps cert passes the spray gate.
**Negative regression:** a declared cert at hire is rejected with VALIDATION_ERROR and no cash movement.

## OPE-03 — Medium — 1.5x overtime not applied on one path

**Source:** the Night cycle uses `OWNER_OPERATOR_BANDS.overtimeMultiplier` (src/farmbench/engine/labor-system.ts:897) and machinery-configure uses 1.5 (src/farmbench/tools/registry/machinery-configure.ts:632), but `assign_task` calls `updateWorkerDay` with `overtimeAllowed: false, overtimeMultiplier: 1` (src/farmbench/tools/registry/field-work.ts:738-742).
**Fix:** pass the catalog overtime multiplier and `overtimeAllowed: hours > shiftHours` in field-work.ts.
**Positive regression:** a 10 h operator day on an 8 h shift pays 2 h at 1.5x once.
**Negative regression:** hours within shift pay the plain rate with no premium.

## OPE-01 — Low — stale wage-band claim

**Source:** operator resolves to the `machinery` band (1800-3200c) via `ROLE_WAGE_BAND` (src/farmbench/engine/labour-management.ts:139-146) and `catalog/data/labour/labour.json`; the prompt claims 1500-3200c (1500 is the `field` band floor).
**Fix:** correct the prompt/docs; the machinery/operator key mismatch is already handled.
**Positive regression:** an operator hire at 1800c is accepted and 3200c is the ceiling.
**Negative regression:** 1500c or 3300c returns WAGE_OUT_OF_BAND.

## OPE-04 — Low — cold-start/calibration claim unverified

**Source:** no cold-start or overdue-calibration gate was found in `src/farmbench/engine/scheduler/index.ts` (direct read).
**Fix:** cite the actual machinery-system symbol or remove the scheduler claim.
**Positive regression:** a calibrated machine binds and runs without delay.
**Negative regression:** an overdue calibration blocks or delays binding with a specific code (symbol to be identified).

## Finding inventory

- OPE-02 (High)
- OPE-03 (Medium)
- OPE-01 (Low)

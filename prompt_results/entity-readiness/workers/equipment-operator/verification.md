# Equipment operator — verification record (re-run 2026-11-28)

## Verified directly from current source

- `HEAD = b170effb` (prior audit used `b22a8a34`); `labor.ts`, `labor-system.ts`, `labour-management.ts`, `labour-ramp.ts`, `workforce.ts`, `task-assignments.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `machinery-system.ts`, `scheduler/machine-capability.ts`, `observe.ts`, and tool registries re-read.
- Symbols confirmed: `workerAvailable` (`labor.ts:418-425`), `updateWorkerDay` (`:144-164`), `settleWorkerPay` (`:317-359`), `OWNER_OPERATOR_BANDS` (`:437-440`), `withinOperatorDailyShiftCap` (`:485-496`), `recordOperatorHoursWorked` (`:503-534`), `NIGHT_FATIGUE_RECOVERY_POINTS` (`:289`), `ROLE_WAGE_BAND.operator='machinery'` (`labour-management.ts:139-145`), `WORKER_SPECIALTIES` (`workforce.ts:29`), `attemptCertification` and `CERT_EXAM_IDS` (`workforce.ts`), `operatorQualifiedForOperation` (`scheduler/index.ts:280-393`), `cdlGateForHaul`/`FARM_CDL_EXEMPT_MILES` (`task-assignments.ts:202,302`), `coldStartFailureRisk` (`machinery-system.ts:1307`, `scheduler/machine-capability.ts:235`), `calibrationOverdue` (`calibration.ts:302`), private Night pass (`labor-system.ts:678`) and `rollInjury` (`:184`), public `createLaborSystem` (`:719`).
- Fix states: hire description at `tools/registry/labor.ts:317`; overtime at `tools/registry/field-work.ts:826`.

## Not verified

- No `bun test`, no full check chain, no live model provider, no public-dispatcher invocation, no fixed-seed 365-day run.
- No runtime proof of cert exams, haul gates, overtime settlement or year-boundary persistence.
- Prior audit folders are `historical`; they did not establish current status.

## Evidence classification

| Class | Used for |
|---|---|
| `source-verified` | All three open findings, both resolved fix states, and every symbol citation |
| `runtime-probed` | None |
| `committed-artifact` | Earlier fix commits as dated evidence only |
| `historical` | Pre-existing `prompt_results/entity-readiness/**`, excluded from status |

## Verdict reconciliation

Overall **Partially functional**: both original engine-level defects are source-fixed; remaining findings are Low-severity doc/citation drift, and economics/durability were not runtime-established, so no runtime success or entity profitability is claimed.

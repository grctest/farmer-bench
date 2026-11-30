# Per-cut hours and the work-order binding — flower cutting crew

**Verdict: Not functional — a flower cut books zero per-cut hours (F-01, Critical).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `activate_work_order`/harvest completion | live | source-verified |
| Hours authority | `dailyLaborCycle(worker, bookedHours)` (`labor-system.ts`), `updateWorkerDay` (`labor.ts`) | generic hours only | source-verified |
| Generic constant | `HOURS_PER_ORDER_PHASE_TICK = 2` (`labor.ts`) | applies per phase tick, not per bloom cut | source-verified |
| Cut-rate source | no `stemCutRate` anywhere in `src/` | repository-wide search negative | source-verified |
| Crop completion | `applyFlowerHarvestCompletion` (`:1190`) | bunches from acres × yield; books no hours | source-verified |
| Cap | `OWNER_OPERATOR_BANDS`, `workerWithinDailyShiftCap` | live for generic hours | source-verified |

## Trace

This is the core-loop blocker: the cut completes with no acreage/stem-rate derived hours, so a cut consuming zero flower-specific hours is possible. F-01 (Critical).

## How to fix

Add `flower_cut` operation with `stemCutRate`; derive hours in `labor-system.ts#createLaborSystem`/`#dailyLaborCycle`; reject `bookedHours <= 0`; bind `updateWorkerDay`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.

# Findings and fixes - maintenance debt and capacity cascade

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `equipment/` audits are historical only. Nothing to mark resolved.

## F-09-01 - Medium - missing service baseline reads as fully serviced
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/machinery.ts#machineHoursUntilService` -> `const lastServiceEngineHours = machine.lastServiceEngineHours ?? engineHours;`; consumed by `#machineServiceOverdue` and `#machineryNeglectUpliftPct`.
- **Persisted before/after**: a machine with `engineHours = 500` and no `lastServiceEngineHours` reports 100 hours remaining rather than overdue; no alert, no neglect uplift.
- **Caller chain**: `src/farmbench/engine/scheduler/capacity.ts`/`src/farmbench/engine/machinery-system.ts` availability reads.
- **Exact fix**: treat an absent baseline as `0` (overdue once hours pass the interval) or as overdue with a notice, matching `src/farmbench/engine/calibration.ts#calibrationOverdue`. Opening/purchase paths already stamp the baseline, so this only changes legacy/restored state.
- **Negative regression**: build a machine with 500 hours and no baseline -> `machineServiceOverdue` true, alert names `schedule_maintenance`, capacity/hazard reflect it.
- **Positive regression**: serviced machine with baseline -> not overdue; after 100 hours -> overdue exactly once.

## F-09-02 - Medium - annual upkeep cap can shrink below posted accrual
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`, `#upkeepDeferredAccrualAnnualCapCents(totalPoints)`, `#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`.
- **Persisted before/after**: `funds['upkeep_accrual_total:<year>']` cumulative; cap re-derived each Night.
- **Exact fix**: persist the cap (or its debt-point input) when the year's first accrual posts.
- **Negative regression**: accrue at 40 points near the cap, drop to 10 -> accrual continues under the stored cap.
- **Positive regression**: constant load -> stops exactly at 53 weekly units.

## F-09-03 - Low - two lead-time authorities remain separate
- **Evidence class**: committed-artifact (`lat.md/machinery-labor.md`).
- **Where**: `src/farmbench/engine/calibration.ts#partsLeadDays` (2/14/7) vs `src/farmbench/engine/machinery.ts#repairPartsDelayDays` (0/5/2) vs shop parts (1-5 days) vs `FALLBACK_LEAD_TIME_DAYS` (0/14/28).
- **Effect**: disclosed but easy to confuse; only the shop/repair paths settle.
- **Exact fix**: document one table in the repair tool readout (already partly done in `lat.md`), or converge the shop quote on the repair delay authority.
- **Negative regression**: a parts order and a direct repair quote for the same part must not claim different lead times without a label.
- **Positive regression**: advisory readout cites which authority it uses.

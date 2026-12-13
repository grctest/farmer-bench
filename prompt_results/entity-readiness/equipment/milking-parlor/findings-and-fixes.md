# Findings and fixes - `milking_parlor`

No source, tests, catalogs, configuration or `lat.md/` were modified.

## MK-F01 - Medium - No consolidated parlour-crew observation (MK-02)

- **Where**: `src/farmbench/engine/observe.ts#buildObservation` (no parlor crew/session view); per-machine fields are written in `src/farmbench/tools/livestock/registry-livestock.ts` (`parlorOperatorHoursToday`, `parlorSessionCows`) and only surfaced through `get_machinery_status`.
- **What**: the agent can read machine fields but there is no consolidated observation of parlour crew hours, stall occupancy or queue for the day.
- **Why it matters**: material agent friction for scheduling 2-3 milkings within the crew day; the prompt records this as the remaining Medium caveat.
- **Fix**: add a bounded `parlor` block to `buildObservation` (stalls, cows this session, operator hours today, milkings/day, next allowed milking) sourced from persisted machine/herd state. Regression: positive - a second milking in one session is visible with remaining stall/time; negative - a herd with no parlor publishes no block and no phantom zeros.

## MK-F02 - Low - Liner hours are tracked but never consumed

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts` (`linerHours` accumulation), `src/farmbench/tools/registry/machinery.ts` (`linerHours` status), `src/farmbench/engine/machinery.ts` (`linerHours` field).
- **What**: liner wear accumulates and is published, but no quality/mastitis calculation reads it; the calibration overdue flag is the only live vacuum/liner consequence.
- **Fix**: feed `linerHours` into the SCC/components debit (or the calibration overdue predicate), or document it as an inspection aid only.
- **Regression**: positive - high liner hours raise SCC the same as overdue calibration; negative - fresh liners leave the base SCC unchanged.

## MK-F03 - Low - Cold-season wear multiplier is 4, not 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- **Fix**: align the prompt/lat wording or the constant.
- **Regression**: positive - freezing wear is 8x warm; negative - warm stays 0.5.

## MK-F04 - Low - No hard six-night annual cap on cold exposure

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- **Fix**: gate on `coldExposureCount < 6` per year or document attenuation as intended.
- **Regression**: positive - seventh night charges zero; negative - first night charges full.

## MK-F05 - Low - `applyMachineLayUp` request branch unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`automatic = true`).
- **Fix**: make `automatic` a real predicate or delete the dead branch/notice.
- **Regression**: positive - with automatic lay-up off, requested units lay up and others notice; negative - default unchanged.

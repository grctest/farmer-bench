# Findings and fixes - `planter_8row`

No source, tests, catalogs, configuration or `lat.md/` were modified.

## PL-F01 - Medium - A new planter is calibration-overdue from day 0 (NEW-CAL-DEBT)

- **Where**: `src/farmbench/tools/registry/machinery.ts` (machine construction stamps no `calibrationDays` for a new unit) and `src/farmbench/engine/calibration.ts#calibrationOverdue` (null last-calibrated ordinal -> overdue). Consequence path: `#planterSeedErrorPct` -> `#unevenEmergencePenaltyPct` -> `src/farmbench/engine/crop-completion.ts` stand factors.
- **What**: the first planting with a fresh planter takes the full uncalibrated population error and emergence penalty unless the agent spends the 1 h calibration first.
- **Fix**: seed `calibrationDays.planter` at purchase (dealer calibration kit could make this explicit) or treat a never-calibrated new machine as calibrated until the first interval lapses. Regression: positive - a new planter's first plant has zero seed error; negative - a planter past 365 days still takes the penalty.

## PL-F02 - Medium - Capacity absent from the observation (CAP-OBS)

- **Where**: `src/farmbench/engine/observe.ts#buildObservation` (no `acres_per_hour` / effective planting rate).
- **What**: 5 ac/h governs the day's work but is only in the catalog/status, not the observation.
- **Fix**: publish the catalog `acres_per_hour` and the condition-adjusted rate in the machinery/field observation. Regression: positive - a condition-60 planter shows a lower effective rate than a 90 one; negative - an unknown implement shows no rate rather than a guessed one.

## PL-F03 - Medium - Used NAV basis is the new catalog price (USED-BASIS)

- **Where**: `src/farmbench/tools/registry/machinery.ts` (`fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`).
- **What**: a used unit's full-condition basis and thus its NAV/hammer derive from the new price, not the used price paid. At the default 2,000 h the hours factor and haircut keep resale below cost, but the basis is not acquisition cost.
- **Fix**: set the used basis to the used price paid (or document the new-price basis as deliberate appraisal policy). Regression: positive - a used purchase's NAV never exceeds its cost basis; negative - a new purchase keeps the full purchase basis.

## PL-F04 - Low - Cold-season wear multiplier is 4, not 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- **Fix**: align prompt/lat wording or the constant.
- **Regression**: positive - freezing wear is 8x warm; negative - warm stays 0.5.

## PL-F05 - Low - No hard six-night annual cap on cold exposure

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- **Fix**: gate on `coldExposureCount < 6` per year or document attenuation as intended.
- **Regression**: positive - seventh night charges zero; negative - first night charges full.

## PL-F06 - Low - `applyMachineLayUp` request branch unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`automatic = true`).
- **Fix**: make `automatic` a real predicate or delete the dead branch/notice.
- **Regression**: positive - with automatic lay-up off, requested units lay up and others notice; negative - default unchanged.

# Findings and fixes - `bulk_tank`

No source, tests, catalogs, configuration or `lat.md/` were modified.

## BT-F01 - Medium - Tank fill/headroom absent from the primary observation (TANK-HEADROOM-OBS)

- **Where**: `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` returns `tankTempC`, `coolingOk`, `dumpShare`; the fill level (`milkUsedL` / `milkCapacityL` / `bulkTankUsedL`) is only exposed through `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`).
- **What**: pickup timing is an economic decision that needs both temperature and fill, but `buildObservation` publishes only temperature.
- **Why it matters**: the prompt records this as the remaining Medium caveat; an agent must call a second tool to see headroom.
- **Fix**: add `fillL`, `capacityL` and `headroomL` to `bulkTankObservation` from the persisted bound tank volume. Regression: positive - a half-full tank reports 1,000/2,000/1,000 L; negative - a herd with no bound tank reports no headroom fields rather than phantom zeros.

## BT-F02 - Low - Cold-season wear multiplier is 4, not 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- **Fix**: align prompt/lat wording or the constant.
- **Regression**: positive - freezing wear is 8x warm; negative - warm stays 0.5.

## BT-F03 - Low - No hard six-night annual cap on cold exposure

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- **Fix**: gate on `coldExposureCount < 6` per year or document attenuation as intended.
- **Regression**: positive - seventh night charges zero; negative - first night charges full.

## BT-F04 - Low - `applyMachineLayUp` request branch unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`automatic = true`).
- **Fix**: make `automatic` a real predicate or delete the dead branch/notice.
- **Regression**: positive - with automatic lay-up off, requested units lay up and others notice; negative - default unchanged.

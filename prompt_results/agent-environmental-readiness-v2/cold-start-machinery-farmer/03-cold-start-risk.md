# Stage 3 - Cold-start risk

Question: does summer diesel in freezing weather create real start-failure risk?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **A published risk band exists.** `COLD_START_UPSET_PCT = 0.25` (`src/farmbench/engine/machinery.ts:1654`); `coldStartFailureRisk(winterDiesel, freezing)` returns 0 when not freezing, 0 when winter diesel, and 0.25 otherwise (`machinery.ts:1657-1662`).
- **It is a hard gate at activation.** The machine-capability gate refuses a work order with `COLD_START_REFUSED` and `enablingTool: 'refuel'` for a fuelled machine with summer diesel in a freezing season (`src/farmbench/engine/scheduler/machine-capability.ts:262-291`).
- **It is a breakdown uplift at Night.** `coldRisk` is computed per working machine and added into `machineBreakdownProbability` (`machinery-system.ts:379-385`; `machinery.ts:362-380`, capped at 0.6).
- **It is a cold-soak input.** `machineColdExposureLossPct(temperatureC, coldStartRisk)` scales condition loss with how far below freezing and with the fuel risk (`machinery.ts:1678-1700`; applied at `machinery-system.ts:2606-2690`).
- **Winter grade is the mitigation.** Refuelling with winter diesel clears the risk stamp (`src/farmbench/tools/registry/machinery-logistics.ts:994-997`).

## What is broken or missing

1. **The risk is flat in temperature.** Any temperature below 2 C gives exactly 25% for summer diesel (`machinery.ts:1657-1662`); -2 C and -25 C are identical. The cold-soak loss does scale with temperature (`:1686-1692`), so the two cold consequences use different severity models (CS-02).
2. **It is binary on fuel grade.** Winter diesel is 0%, summer is 25%; blends, fuel age and cloud point are not modelled.
3. **The 0.25 is reused for water freeze.** `sprayerWaterFreezeRisk` returns the same `COLD_START_UPSET_PCT` for residual water in a sprayer (`machinery.ts:1672-1674`), conflating fuel gelling with water expanding (CS-08).
4. **The capability gate excludes tankless machines from the start half** (`machine.fuelTankL !== undefined`, `machine-capability.ts:272-274`) while the Night pass gives every `winterExposureEligible` tankless machine the water-freeze risk (`machinery-system.ts:380-385`). The two paths attribute different risk to the same implement.

## Fixes

- Make the start risk a bounded curve in temperature (e.g. `min(0.9, 0.25 * (2 - T) / 10)` for T < 2) with a published table, or document the flat band as a deliberately conservative constant.
- Give water-freeze its own constant and message instead of reusing the diesel band.
- Align the capability gate and the Night pass on which machines carry which risk (fuel gelling vs residual water).

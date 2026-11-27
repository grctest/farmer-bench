# Stage 5 — Wear

Question: is cold-season wear genuinely doubled rather than flat?

## Design intent

`lat.md/machinery-labor.md#Machinery wear`: machines accumulate hours, lose condition and need service; the prior audit found no temperature input to `applyMachineWear`.

## What works

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER = 2` (`:83`) is exported and imported by `machinery-system.ts:17`.
- `src/farmbench/engine/machinery-system.ts:217` sets `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` using the temperature-aware `isFreezingSeason` verdict (`:180`). Both the normal wear apply (`:248`) and the breakdown wear (`:231`) use this factor. So working a machine in freezing conditions doubles its condition loss — the previously missing mechanic is now live.
- `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:992-1009`) adds a separate nightly loss for unstored machines, scaled by `(2 °C - temperature)/10`, cold-start risk and an 8% cap.
- `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:1058-1109`) applies that loss nightly (max six charges/year, `:1097`), reduces `condition` and `resaleValueCents` from `fullConditionValueCents`, and records `coldStartRiskPct`, `lastColdExposureDay`, `coldExposureCount`.

## What is broken / missing

- Double wear still requires actual work hours; the separate cold-soak loss is the consequence for idle machines. An agent comparing "worked in cold" vs "parked in cold" sees two different curves with no unified readout.
- `applyMachineWear` itself (`machinery.ts:47-62`) still has no season input; the multiplier is applied by the caller, so any other caller of `applyMachineWear` (e.g. harvest downtime) would not double in cold.

## How to fix

- Pass an explicit `season`/`temperature` option into `applyMachineWear` so the multiplier is applied at the single source of truth.
- Publish `weatherWearDeltaPct` and cumulative `coldExposureCount` in `get_machinery_status` (the former is already returned at `tools/registry/machinery.ts:286`).

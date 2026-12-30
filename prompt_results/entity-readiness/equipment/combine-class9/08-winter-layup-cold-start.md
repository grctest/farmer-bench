# 08 — Winter lay-up and cold start

## Scope

`lay_up_machine` cost and seam, Night lay-up, cold-start risk, cold-soak
condition loss and the annual exposure cap.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Lay-up tool | `lay_up_machine` is provider-visible, phase `M/A/E`, posts `MACHINE_LAY_UP_COST_CENTS = 8_500` as `repairs`/`cash`, stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`; refuses `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS` | `tools/registry/machinery-logistics.ts#layUpToolEntry` | source-verified |
| Night lay-up | `applyMachineLayUp` runs in the Night pass; auto-lays idle machines in freezing season, otherwise only on `layUpRequested`; needs an intact `machine_shed` with room | `engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Shed capacity | `SHED_SQ_FT_PER_IMPLEMENT = 200`; opening `machine_shed` 3,000 sq ft → 15 slots (the opening fleet is 10) | `engine/infrastructure-assets.ts`, `engine/scenario.ts` | source-verified |
| Unlay | `unlay_machine` clears the lay-up stamps for the published price; `MACHINE_LAID_UP` gates work | `tools/registry/machinery-logistics.ts#unLayUpToolEntry`, `engine/scheduler/machine-capability.ts` | source-verified |
| Cold start | `coldStartFailureRisk(winterDiesel, freezing) = 0.25` (summer fuel in a freeze); `COLD_START_REFUSED` on a fuel-seam machine that is not winterised; `enablingTool: refuel` | `engine/machinery.ts#coldStartFailureRisk`, `engine/scheduler/machine-capability.ts` | source-verified |
| Cold soak | `machineColdExposureLossPct` up to 8%/night by severity; `applyMachineColdExposure` charges one exposure per machine per night, decays `baseLoss × max(0.1, 1/(1 + count×0.25))`, skips laid-up/covered machines | `engine/machinery.ts#machineColdExposureLossPct`, `engine/machinery-system.ts#applyMachineColdExposure` | source-verified |
| Annual cap | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` reset per year; the Night loop stops after 6 exposures | `engine/machinery.ts`, `engine/machinery-system.ts` | source-verified (C9-03 resolved) |
| Persistence | `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount` persisted; clearing on a warm night when risk > 0 | `engine/machinery-system.ts` | source-verified |

## Findings

- **C9-03 (resolved):** the prior “no annual cold-exposure cap” caveat no
  longer holds; the cap is 6 per machine-year.
- No new defect in lay-up/cold-start.

## Status

- Lay-up, cold start, cold soak, cap and persistence: **source-verified**.
- Runtime: not probed.

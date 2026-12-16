# Stage 1 — Orientation

Question: does the agent see which machines are idle and their lay-up state?

## What works

- **source-verified** `MachineState` (`src/farmbench/engine/machinery.ts`) carries
  `laidUp`, `layUpRequested`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`
  and `winterDiesel`; `get_machinery_status` returns the fleet records, and
  `machineColdExposureComparator` publishes the exposed-vs-laid-up loss comparison as an
  observation (lat.md `environmental-systems#Waste handling`).
- **source-verified** `layUpProtectionActive(machine, yearIndex)` reads those fields, so the
  status and the Night pass agree on whether a machine is protected.

## Gaps

- Status does not say which machines are *idle and eligible* for lay-up tonight, nor how
  many shed slots remain; the agent must infer from work orders and shed capacity.
- `layUpThroughYearIndex` is optional; nothing tells the agent how long protection lasts.

## Fix

- `src/farmbench/tools/registry/machinery.ts#get_machinery_status`: add
  `layUpEligible`, `shedSlotsFree` and `protectionThroughYearIndex` per machine.

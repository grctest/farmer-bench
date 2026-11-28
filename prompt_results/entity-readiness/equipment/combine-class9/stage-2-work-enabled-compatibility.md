# Stage 2 — Work enabled and compatibility — Combine (class 9)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `harvest`/`unload_grain`/`transport_machine`, 420 bu tank | `catalog/data/equipment.json` |
| source-verified: header crop scope and 18% mismatch outcome | `engine/machinery.ts#headerCoversCrop:797`; `engine/harvest.ts#headerMismatchOutcome:347` |
| source-verified: matched header produces persisted grain | `engine/harvest.ts#harvestToInventory:547` |
| source-verified: 420 bu tank buffers longer before unload | `catalog/data/equipment.json#grain_tank_bu`; `engine/storage-logistics.ts:481` |

## Trace

`checkMachineConfigure` and `headerCoversCrop` accept only a header whose crop scope covers the target; a mismatched header yields the 18% `headerMismatchOutcome` loss rather than silent harvest. Header switching costs 1 h with switch km from `travelSpeedKphFor`. A matched header produces persisted grain inventory through `harvestToInventory`, and the 420 bu tank buffers longer before an unload is required. F-EQ-03 documented in `findings-and-fixes.md`. Evidence class: **source-verified**; no dispatcher probe.

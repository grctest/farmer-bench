# Stage 2 — Work enabled and compatibility — Combine (used class 7)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `harvest`/`unload_grain`/`transport_machine`, 350 bu tank | `catalog/data/equipment.json` |
| source-verified: header crop scope and 18% mismatch outcome | `engine/machinery.ts#headerCoversCrop:797`; `engine/harvest.ts#headerMismatchOutcome:347` |
| source-verified: matched header produces persisted grain | `engine/harvest.ts#harvestToInventory:547` |
| source-verified: header switch 1 h with catalog travel | `tools/registry/machinery-configure.ts:241`; `engine/machinery.ts#travelSpeedKphFor:663` |

## Trace

`checkMachineConfigure` and `headerCoversCrop` accept only a header whose crop scope covers the target (corn/corn_early/sorghum/sunflower etc.); a mismatched header yields the 18% `headerMismatchOutcome` loss rather than silent harvest. Header switching costs 1 h with switch km from `travelSpeedKphFor`. A matched header produces persisted grain inventory through `harvestToInventory`. F-EQ-03: field plans derive header catalog width/speed with an 8 kph ceiling; the combine's own rating governs switch travel. Evidence class: **source-verified**; no dispatcher probe.

# Gate 1 — Triggerable and reachable

Verdict: **Partially verified**.

| Path | Public action | Handler / symbol | Evidence |
|---|---|---|---|
| Acquire mixer/parlor/tank | purchase | catalog `construct` specialists (`equipment.json:918`, `:945`, `:973`) | source-verified (catalog) |
| Dairy bootstrap | dairy path | `dairyBootstrapPath` (`engine/dairy-operations.ts:71`) | source-verified |
| Ration | ration tools | `rationSwitchPenalty` (`engine/livestock-ration.ts:460`), `feedHazardFromCatalog` (`:367`) | source-verified |
| Tank cooling | Night | `tankCoolingOk` (`engine/dairy-operations.ts:175`), `servicedCoolerCapacityCPerTick` (`:283`) | source-verified |
| Calibration | `calibrate_equipment` | `CALIBRATION_KINDS` includes `tmr_mixer`, `milking_parlor` (`engine/calibration.ts:54`) | source-verified |
| Repair | `repair_machine` | `tools/registry/machinery-repair.ts:47` | source-verified |

The three assets are absent from the opening fleet, so their chains require acquisition first. Bootstrapping the dairy herd and the exact purchase/milking tool path were not traced end-to-end (not re-probed).

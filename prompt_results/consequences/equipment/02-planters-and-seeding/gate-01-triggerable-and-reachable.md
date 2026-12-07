# Gate 1 — Triggerable and reachable

| Field | Value |
|---|---|
| Public tool/action | `create_operation_work_order` / plant work order, `configure_machine`, `calibrate_equipment {kind:'planter'}`, `repair_machine`, `schedule_maintenance`, `buy_machine` |
| Schema | Planter mount `tractor`, `required_power_hp` 75/150/150 from catalog; `checkMachineConfigure` enforces power and capability. |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts` (seed lot selection/eligibility), `registry-work-orders.ts` activation. |
| Engine mutation | `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]` calibration consequences; `[[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]]`. |
| Persisted state | `calibrationDays.planter`, stand/population on field, seed lot quantity, machine condition. |
| Observation/alert | `PLANTER_UNCALIBRATED` with `calibrate_equipment`; planting-window warnings. |
| Recovery | recalibrate, clean, repair, reseed/replant. |
| Evidence class | source-verified (calibration + catalog) / partially read (crop-completion) |

Assessment: reachable. Underpowered binding is refused (`IMPLEMENT_INCOMPATIBLE`).
Potato planter is restricted to crop scope `potato` by catalog.

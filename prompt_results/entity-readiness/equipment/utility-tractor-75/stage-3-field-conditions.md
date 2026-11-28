# Stage 3 — Field conditions — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: wear `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `engine/machinery.ts#applyMachineWear:232-255` |
| source-verified: mud ×2.5, frost ×1.6, forced ×1.5 multipliers | `engine/machinery.ts#weatherWearMultiplier:152` |
| source-verified: grounding below 40 condition stops work | `engine/machinery.ts#machineGrounded:578`, `#GROUNDED_CONDITION:509` |
| source-verified: 7 L/h burn against 70 L tank | `catalog/data/equipment.json`; `engine/machinery.ts#machineFuelBurnL:1280` |

## Full implementation trace

**Public tool/action.** Work-order activation and `get_machinery_status`; weather is read from persisted `DailyWeather`.

**Registration/availability.** A trafficability or grounding gate refuses impossible work before hours are consumed.

**Handler → engine mutation.** `applyMachineWear` computes base wear from hours × `wearFactor` × 0.1 and multiplies by the weather factor (cold-season `wearFactor` 2 vs warm 0.5; mud/frost/forced multipliers in `weatherWearMultiplier`), capping at 5 points, and recomputes resale from the stable basis. `machineGrounded` refuses work at condition < 40. `machineFuelBurnL` debits 7 L/h from the 70 L tank.

**Scheduler/Night.** Wear and fuel are applied during progress; Night notices report low reserve and grounded orders.

**Persisted state/invariants.** Condition, engine hours, mud-work hours and tank litres persist as integers/bounded values.

**Observation/alert.** Status and alerts disclose condition, weather wear delta and fuel reserve with `refuel` / `repair_machine` enabling tools.

**Ledger/NAV/settlement.** Wear changes resale basis; no free work is completed on a grounded or empty-tank machine.

## Conclusion

Best/worst field mechanics are live and persisted. Fully functional. Evidence class: **source-verified**; no dispatcher probe.

# Stage 3 - Best and worst conditions

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Ambient-driven warming (passive conduction toward ambient) | `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (`TANK_PASSIVE_CONDUCTIVITY`, `TANK_MAX_PASSIVE_RISE_C`) | source-verified |
| Cooler-failure +3 C/tick rise | `nextTankTempC` (`TANK_TEMP_RISE_PER_TICK_C` when `coolerFailure`) | source-verified |
| Recovery at serviced capacity | `nextTankTempC` (`TANK_TEMP_RECOVERY_PER_TICK_C`), `#bulkTankCoolerCapacityCPerTick` | source-verified |
| Mud x2.5, frozen x1.6, forced x1.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Cold factor (source 4) vs warm 0.5 | `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | source-verified |
| Temperature/headroom disclosure | `src/farmbench/engine/observe.ts#buildObservation` (`bulkTank`) | source-verified (temperature; headroom missing - BT-F01) |

## Notes

- Best: shaded, ventilated, sealed, 20 C ambient, working compressor -> temperature held near the 3 C target. Worst: hot ambient, open lid, failing compressor -> warming toward 4 C and then the graded dump.
- **BT-F02 (Low)**: cold wear factor is 4 in source, not the prompt's 2.
- No weather scenario was probed.

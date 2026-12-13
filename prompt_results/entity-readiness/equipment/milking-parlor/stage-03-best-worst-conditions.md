# Stage 3 - Best and worst conditions

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear `min(5, hours x wearFactor x 0.1 x weatherMultiplier)` | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Mud x2.5, frozen x1.6, forced x1.5 | `#weatherWearMultiplier` | source-verified |
| Cold factor (source 4) vs warm 0.5 | `src/farmbench/tools/livestock/registry-livestock.ts` (milking wear call); `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | source-verified |
| Weather visible before committing | registry-livestock reads `dailyWeather(...).tMinC`, passes `temperatureC`/`freezing`/`trafficOverride` | source-verified |
| Heat/cold stress and cooler state | `src/farmbench/engine/dairy-operations.ts#nextTankTempC`, `#dairyTankTick`; herd `scc`/mastitis state | source-verified |

## Notes

- **Worst**: dirty/injured cows, broken vacuum, extreme temperatures; the tank temperature gate blocks sale and the parlor condition gates throughput.

- **MK-F03 (Low)**: cold wear factor is 4 in source, not the prompt's 2.
- A forced milking (`force: true`) sets `trafficOverride` and takes the x1.5 wear penalty as a recorded consequence.
- No weather scenario was probed.

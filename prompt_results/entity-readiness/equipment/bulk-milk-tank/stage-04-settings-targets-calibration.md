# Stage 4 - Settings, temperature targets and calibration

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Target 3 C, safe max 4 C, full dump 9 C | `src/farmbench/engine/dairy-operations.ts#TANK_TEMP_TARGET_C`, `#TANK_TEMP_SAFE_MAX_C`, `#TANK_TEMP_FULL_DUMP_C` | source-verified |
| Tick moves temperature and grades the dump | `#nextTankTempC`, `#tankDumpShare`, `#dairyTankTick` | source-verified |
| 4 C affects quality; 9 C dumps inventory | `#tankCoolingOk`; `#tankDumpShare` (0 at <=4, 1 at >=9); collection gate `DAIRY_TANK_TEMP_REFUSED` path in `dairy-operations.ts` | source-verified |
| `thermostat` calibration kind and interval | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (`thermostat: 180`) | source-verified |
| Lapsed thermostat cuts cooler capacity to a 0.6 factor | `dairy-operations.ts#bulkTankCoolerCapacityCPerTick` (`THERMOSTAT_LAPSE_CAPACITY_FACTOR`), `#calibrationOverdue` | source-verified |
| A caller cannot set temperature by label | temperature is persisted herd/tank state advanced by the tick; inputs expose no temperature setter | source-verified |

## Notes

- Best: thermostat calibrated, tank clean, cooler at full capacity -> holds 3 C. Worst: lapsed thermostat (60% capacity) plus a failure event -> warming toward the dump threshold.
- The thermostat seam is live (capacity factor), so no calibration gap is reported.


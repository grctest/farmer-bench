# Stage 5 - Cold chain

Do per-tick warming/cooling, dump shares, notices, recovery and Night emergency effects work through `manage_dairy action=cool_tank|service_cooler`?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation / notice | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tank tick | every tick | `dairyTankTick({isDairy, priorTankTempC, coolerFailure, ambientC, coolerCapacityCPerTick})` -> `nextTankTempC`, `tankDumpShare` | `herd.tankTempC` | - | - | `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#tankDumpShare` | source-verified |
| Warming/cooling | - | ambient conduction capped at 4 C/tick; failure adds 3 C/tick and disables removal; cooler removes up to its capacity; floor target 3 C; ceiling ambient | - | - | - | `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (`TANK_TEMP_RISE_PER_TICK_C`, `#TANK_TEMP_RECOVERY_PER_TICK_C`, `#TANK_PASSIVE_CONDUCTIVITY`, `#TANK_MAX_PASSIVE_RISE_C`) | source-verified |
| Dump share | milking production | `tankDumpShare`: 0 at <= 4 C, 1 at >= 9 C, linear between | reduces product units per head | - | - | `#tankDumpShare`, `src/farmbench/engine/livestock-tick.ts` (`unitsPerHead` with `tankDumpShareValue`) | source-verified |
| Notice | Night/tick | `tankDumpNotice` -> `WARM_TANK` / `COOLER_FAILURE` | - | notices | - | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` | source-verified |
| Emergency cool | `manage_dairy action=cool_tank` | costs `COOL_TANK_COST_CENTS` (900), sets `tankTempC = 3` | `herd.tankTempC` | result | utilities/cash | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Cooler service | `manage_dairy action=service_cooler` | costs `COOLER_SERVICE_COST_CENTS` (4,500), sets `cooler = {capacity: servicedCoolerCapacityCPerTick(ambient), working: true, lastService*}` | `herd.cooler` | result includes ambient and installed capacity | repairs/cash | same, `#servicedCoolerCapacityCPerTick` | source-verified |
| Thermostat lapse | - | `THERMOSTAT_LAPSE_CAPACITY_FACTOR` (0.6) until calibrated | calibration stamp | - | - | `src/farmbench/engine/dairy-operations.ts#THERMOSTAT_LAPSE_CAPACITY_FACTOR` | source-verified |
| Safe threshold | - | `tankCoolingOk` hardcodes `<= 4`; `TANK_TEMP_SAFE_MAX_C` = 4 | - | observation `tankSafeMaxC` | - | `src/farmbench/engine/dairy-operations.ts#tankCoolingOk`, `#TANK_TEMP_SAFE_MAX_C` | source-verified |

## Findings

- **F2 (Low): duplicated safe-temperature literal.** `tankCoolingOk` returns `tankTempC <= 4` instead of comparing with `TANK_TEMP_SAFE_MAX_C`; the two agree today but can drift. Fix: use the constant in `tankCoolingOk`.
- The paid recovery pair is complete: `cool_tank` cools the milk now, `service_cooler` repairs capacity against ambient heat, and both read persisted state rather than caller values. Correct.

F1 (temperature authority parity) is documented in stage 6 because it is a collect-vs-sale mismatch.

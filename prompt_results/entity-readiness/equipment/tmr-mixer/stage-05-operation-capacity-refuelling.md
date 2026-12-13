# Stage 5 - Operation, capacity, buffers and refuelling

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Rated draw 5 L/h | catalog row; `src/farmbench/tools/registry/inputs.ts` (`mix_tmr` reads `fuel_l_per_hour`) | source-verified |
| Fuel from the wagon tank, 5 L reserve | `mix_tmr` (`fuelBurnAgainstReserve(tankBeforeL, burnL)`; `FUEL_RESERVE_LOW` with `enablingTool: refuel`) | source-verified |
| Diesel quote 120 c/L + 15 c/L delivery; bulk tiers | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS` | source-verified |
| Refuel tool | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | source-verified |
| Batch capacity 2,000 kg/h | `mix_tmr` (`TMR_MIX_KG_PER_HOUR`) | source-verified |
| Component buffers | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`; `mix_tmr` lot consumption | source-verified |
| Short component is actionable, not partial | `mix_tmr` (`INSUFFICIENT_INVENTORY` with `missing` before fuel is charged) | source-verified |

## Findings

- **TMR-F01 (High)**: the wagon has no catalog tank (`fuel_capacity_l: null`), so `mix_tmr` falls back to `TMR_DEFAULT_TANK_CAPACITY_L` (100) and persists `fuelTankL` after each mix while `fuelCapacityL` stays undefined. `refuel` then refuses the same machine: the `POWER_UNIT_REQUIRED` branch fires when `machine.fuelCapacityL === undefined && catalogEntry.fuel_capacity_l === null`, telling the agent to refuel its tractor power unit - but `mix_tmr` draws from the wagon's tank, not the tractor's. Once the 100 L fallback reaches the 5 L reserve, `FUEL_RESERVE_LOW` names `refuel` as the enabling tool and that tool cannot fill this machine. This is the known "tmr-tank" Medium plus a dead recovery that makes it High.
- Fix: publish a real `fuel_capacity_l` for `tmr_mixer` (or draw from the bound tractor), and stamp `fuelCapacityL` when mixing; make `refuel` accept the wagon. Regression: positive - mix, drain, refuel, mix again; negative - a tractor-drawn implement with a null tank still refuses refuel and never burns.

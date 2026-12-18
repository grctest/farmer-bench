# Stage 2 - Housing and siting: best and worst

**Verdict: partial.** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Freestall housing exists | dairy indoor housing | `src/farmbench/engine/housing.ts#HOUSING_KINDS` includes `freestall`; spec `{ label: 'Freestall + parlor (dairy indoor)', welfareHousingPoints: 12, bunk 60 cm/head, trough 0.1/head, housingCost 3¢/head-day }`; buyable through `housingToolEntries` `create_housing` | source-verified | met |
| Parlor + bulk tank machines | catalog machines | `catalog/data/equipment.json`: `milking_parlor` (6 stalls, 9,000,000¢, lead 28 d), `bulk_tank` (2,000 L, 2,200,000¢, lead 14 d) | source-verified | met |
| Capacity enforced at purchase | 40 + structure headroom | `HERD_CAPACITY_CAPS` check then `checkHousingCapacity` (`registry-livestock-sales.ts#buyLivestock`) | source-verified | met |
| Capacity enforced in the tick | density denominator | `src/farmbench/engine/livestock-tick.ts`: `housingCap = HERD_HOUSING_CAPS[speciesId] ?? 100`; density ratio drives overstock condition/mortality; `livestock-welfare.ts#herdWelfare` uses the same cap for the space score | source-verified | met |
| Tank temperature persisted and advanced each tick | yes | `HerdState.tankTempC`; `livestock-tick.ts#finalizeHerdTick` persists `tankTempC`; `src/farmbench/engine/dairy-operations.ts#dairyTankTick`/`#nextTankTempC` run every herd tick with ambient `tMaxC`, bound cooler capacity and the active `cooler_failure` event (`src/farmbench/engine/livestock.ts#updateLivestock` reads `isEventActive(..., 'cooler_failure')`) | source-verified | met |
| Tank gates | target 3, safe max 4, full dump 9, +3/tick failure | `TANK_TEMP_TARGET_C 3`, `TANK_TEMP_SAFE_MAX_C 4`, `TANK_TEMP_FULL_DUMP_C 9`, `TANK_TEMP_RISE_PER_TICK_C 3`; `#tankDumpShare` = 0 ≤4 °C, linear to 1 at 9 °C | source-verified | met |
| Cooler capacity is a real lever | service sized to ambient | `#requiredCoolerCapacityCPerTick`, `#servicedCoolerCapacityCPerTick` (max 5), `manage_dairy action=service_cooler` (4,500¢) and `action=cool_tank` (900¢); bound tank condition and thermostat calibration scale capacity (`#bulkTankCoolerCapacityCPerTick`) | source-verified | met |
| Full dump is a real loss | not cosmetic | `productUnitsPerHead` returns 0 at dumpShare ≥ 1; `finalHerd` zeroes held `productUnits` on a Night full dump; a memo ledger entry is posted (`dumpedMilkLossCents`). See D-F11 for the memo's net-zero accounting. | source-verified | partial (units are lost; the ledger entry nets to zero) |
| `herdWelfare` reads tank state | yes | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` reads SCC and mastitis for dairy but never `tankTempC`, cooler state or bulk-tank occupancy | source-verified | **missed** (D-F5) |
| Agent can see tank/stall state before buying | yes | `get_livestock_guide` publishes prerequisites and ration/cycle; `manage_dairy action=get_dairy_status` requires an existing dairy herd (`UNKNOWN_HERD` otherwise); stall cleanliness is visible through care status after ownership, not before purchase | source-verified | partial |

## Trace

- Tools: `create_housing` (`housingToolEntries`), `buy_machine` (`machineryToolEntries`), `buy_livestock`, `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, order 94.5, phase M/A/E, available only with a dairy herd), `manage_livestock` chores.
- Handler: `manage_dairy` resolves the herd by id **and** `speciesId === 'dairy_cow'`, then dispatches `bind_tank`/`cool_tank`/`service_cooler`/`treat_mastitis`/`clean_spill`/`repair_fire`/`get_dairy_status`.
- Engine: `dairyTankTick`, `nextTankTempC`, `tankDumpShare`, `bulkTankObservation`, `headWeightedTankTempC`, `coolerForHerdWithTank`.
- Night: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (inside `updateLivestock`) advances tank physics and the dump gate; `src/farmbench/engine/finance/lifecycle-night.ts` and the labour Night pass settle incidents.
- Persisted: `HerdState.tankTempC`, `cooler`, `tankMachineId`, `milkingParlorMachineId`, `bulkUsseL`; `state.machinery.machines[].milkUsedL`.
- Observation: `observe.ts`/`observe-views.ts` publish `bulkTankObservation` (tankTempC, coolingOk, dumpShare); `observe-alerts.ts` raises a WARM_TANK-style alert above 3 °C.
- Ledger/NAV: dump memo entry; inventory/live value via herd `valueCents`; no tank-specific NAV bucket.
- Invariants: `invariants-livestock.ts#assertLivestock` bounds `tankTempC` to -50..100.

## Notes / limits

- The tank warms passively every tick toward ambient (`TANK_PASSIVE_CONDUCTIVITY 0.12`), so a default 1.5 °C/tick cooler cannot hold 3 °C on a warm day until `service_cooler` raises capacity. This is a real, priced mitigation, not cosmetic.
- The prompt's "warming +3 °C per tick" corresponds to the faulted-cooler path, not the healthy path.
- Overcrowding beyond 40 is only reachable by births or by another dairy herd sharing the species cap; the buy path is capped.

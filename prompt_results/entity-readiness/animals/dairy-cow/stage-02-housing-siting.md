# Stage 2 — Housing and siting: best and worst

## Scope

The dairy cow does best in a clean, comfortable freestall with a working parlor
and a bulk tank held near 3 °C (safe ≤4 °C, full dump at 9 °C, +3 °C/tick while
the cooler fails). Worst housing is overcrowding beyond 40 head, stale stalls, a
malfunctioning parlor or a warm tank.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Housing cap | `livestock-constants.ts#HERD_HOUSING_CAPS.dairy_cow = 40`; `registry-livestock-sales.ts#HERD_CAPACITY_CAPS.dairy_cow = 40`; buy path rejects `head > cap` before write | source-verified |
| Facility capacity | catalog `facility_dairy_freestall_medium` (300), `_large` (600); buy validates `currentHead + head <= design_head_capacity` and species, but the species 40 cap governs | source-verified |
| Overstock in tick | `advanceHerdForTick` computes `densityRatio = headAfterFox / HERD_HOUSING_CAPS`; `overstock` (above 0.85, capped 2) feeds `settleMortality` and `stressLoad` | source-verified |
| Housing kind | `herd.housing` / `state.housings[kind]` read by `livestock-welfare.ts#herdWelfare` (`HOUSING_GUIDE_MATRIX`) | source-verified |
| Tank state | `dairy-operations.ts#nextTankTempC` + `#dairyTankTick`; constants: target 3, safe max 4, full dump 9, failure rise 3, recovery 1.5, passive `0.12×(ambient−tank)` capped 4 | source-verified |
| Tank persisted/advanced | `advanceHerdForTick` calls `coolerForHerdWithTank` (bound `bulk_tank` machine condition + thermostat calibration) and `dairyTankTick`, writes `tankTempC` and scales `productUnitsPerHead` by `(1 − dumpShare)` | source-verified |
| Tank binding | `tools/registry/animal-care.ts#manage_dairy action=bind_tank` verifies a delivered/serviceable `bulk_tank`; `action=service_cooler` sets capacity sized to ambient; `action=cool_tank` resets to 3 °C for 900 ¢ | source-verified |
| Observation | `bulkTankObservation([herd])` (single authority via `headWeightedTankTempC`) published in herd block (`tankTempC`, `dumpShare`, `coolerWorking`, `coolerCapacityCPerTick`, `tankTargetC/SafeMaxC/FullDumpC`) and in `manage_dairy get_dairy_status` | source-verified |
| Full dump is real | `tankDumpShare` = 1 at ≥9 °C → production 0 (`productUnitsPerHead`) and `milkOutletBlock` `DUMPED` / `sell` `COOLER_FAILURE`; `tankDumpNotice` emits `WARM_TANK`/`COOLER_FAILURE`; alerts in `observe-alerts.ts` | source-verified |
| Parlor | collect requires a delivered `milking_parlor` or serviced robotic milker (`assetForRule(state,'set_milking')`); checks stalls (`PARLOR_OVER_CAPACITY`), `PARLOR_BUSY`, out-of-service (`MACHINE_OUT_OF_SERVICE`), condition and wear | source-verified |
| Welfare reads | `herdWelfare` reads capacity/space, housing kind, health, SCC, care, facility; **not** tank temp; bedding is scored only for `layer`/`broiler` | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `manage_dairy`, `buy_livestock`, `manage_livestock` | source-verified |
| Reachable | pass — `buy_machine` sells `bulk_tank` (2,200,000 ¢) and `milking_parlor` (9,000,000 ¢); prerequisites surfaced | source-verified |
| Executed | wired — tank temp advances in the tick; dump scales production | source-verified |
| Effective | partial — graded dump/price works at tick and sale, but collect hard-dumps at >4 °C (F-01) | source-verified |
| Observable / recoverable | pass — tank/alert/enabling tools (`cool_tank`, `service_cooler`, `repair_machine`) | source-verified |
| Settled / durable | pass — `tankTempC` persisted; dump loss is a real yield loss | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-01 (High):** collection dumps the whole stored milk pool at any tank temp
  above 4 °C instead of applying the graded `tankDumpShare`; the 4–9 °C partial
  tier is unreachable at collect.
- **F-06 (Medium):** `herdWelfare` does not read tank temperature or dairy
  bedding cleanliness (stale stalls are only a mastitis pressure multiplier).
- **Note:** facility catalog capacities (300/600) are far above the species cap
  (40); the cap is the binding ceiling, so the freestall facility is not itself a
  live constraint beyond 40 head.

**Stage outcome:** source-verified as implemented; graded warm-tank defect open.

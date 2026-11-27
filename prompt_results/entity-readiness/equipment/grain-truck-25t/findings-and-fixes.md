# Findings and fixes — grain truck + trailer (25 short tons) (`grain_truck_25t`)

All findings are **source-verified** against current `src/farmbench/**` read during this audit. No runtime probe was authorized; no success claim is made. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc/helper drift.

| ID | Severity | Finding |
|---|---|---|
| dist-fuel | Medium | Road-haul distance burn is charged once per progress tick, not once per delivered load |
| truck-tank | Medium | A newly bought truck is not stamped with its published 300 L tank |
| config-obs | Medium | Configured state is written but not published by `get_machinery_status` |
| payload-weight | Low | Haul payload arithmetic hardcodes 56 lb/bu for every grain |
| odom-drift | Low | Design doc says the 500 km odometer is realism-only; source runs it in every ruleset |
| auction-fee | Low | The 7,500¢ fee is charged on a failed settlement, not when relisting |

## dist-fuel — Medium — Road-haul distance burn is charged once per progress tick, not once per delivered load

**Evidence.** `engine/machinery-system.ts:624-655` `roadHaulBurnL` returns `haulDistanceKmForDest(dest) * fuel_l_per_km * truckLoadsForBushels(bushels) * (1+uplift)` and ignores both the `hours` argument and the order's `totalDistanceKm`/`remainingDistanceKm` (`engine/scheduler/work-orders.ts:928-958`). `engine/scheduler/index.ts:2082-2110` calls `workOrderFuelBurnL` on **each** progressed work-order tick; a haul that spans three phases therefore burns the full one-way distance three times.

**Impact.** Road-haul distance burn is charged once per progress tick, not once per delivered load. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Add `lastChargedDistanceKm` to the work order (`engine/scheduler/work-orders.ts`), derive consumed km as `totalDistanceKm - remainingDistanceKm` at `engine/machinery-system.ts:624-655`, and charge only the delta; persist the charged km so the machinery-system tank draw at `:338-352` and the scheduler posting share one seam.

**Positive regression.** A single 18 km, one-load elevator haul with a 300 L tank lowers the tank by exactly 6.3 L and posts one matching `fuel`/`inventory` ledger pair.

**Negative regression.** The same 18 km haul split over three progress ticks lowers the tank by 6.3 L in total, not 18.9 L; a zero-progress tick burns 0 L.

## truck-tank — Medium — A newly bought truck is not stamped with its published 300 L tank

**Evidence.** The buy handler mints `fuelTankL`/`fuelCapacityL` only for irrigation (`tools/registry/machinery.ts:1256-1264`) and loader-family kit (`loaderFuelStamp`, `:159-174,1265`); the truck branches at `:1188-1283` carry no tank stamp. The opening fleet *is* stamped through `engine/scenario.ts:404-411` `fuelCapacityFor`. Consequence: a bought truck reports `inFuelRegime:false` (`machinery.ts:778`), skips the tick tank draw (`machinery-system.ts:327-352`) and cold soak (`:1669-1675`), while scheduler cost posting still burns road distance.

**Impact.** A newly bought truck is not stamped with its published 300 L tank. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** In `tools/registry/machinery.ts` buy/lease handlers, extend the catalog-derived stamp beyond `kind==='loader'|'irrigation'` to any row with `fuel_capacity_l > 0` (mirroring `engine/scenario.ts:404-411`), and set `winterExposureEligible:true`.

**Positive regression.** A bought `grain_truck_25t` reports `fuelTankL:300`, `fuelCapacityL:300`, `inFuelRegime:true` and its 0.35 L/km burn depletes the tank.

**Negative regression.** A machine whose catalog `fuel_capacity_l` is null (planter, TMR wagon) still receives no phantom tank and is refused by `refuel` with `POWER_UNIT_REQUIRED`.

## config-obs — Medium — Configured state is written but not published by `get_machinery_status`

**Evidence.** `configure_machine` persists `configure.{attachmentId,headerId,implementWeightKg,installedOptions,ballastKg,tyrePressureKpa}` (`tools/registry/machinery-configure.ts:500-535`), but the status projection at `tools/registry/machinery.ts:760-855` exposes only `attachmentId`/`headerId` and the catalog `payloadTons` (`:836-839`); `configure` and `installedOptions` are absent. An agent cannot read back the trailer/ballast/option state it paid for.

**Impact.** Configured state is written but not published by `get_machinery_status`. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Add `configure: machine.configure ?? null` and `installedOptions: machine.configure?.installedOptions ?? []` to the `get_machinery_status` data map at `tools/registry/machinery.ts:828-855`; add the same keys to the observation view in `engine/observe.ts`.

**Positive regression.** A configured unit reports its exact persisted `configure` block and `installedOptions` on the next status call.

**Negative regression.** An unconfigured unit reports `configure:null` and `installedOptions:[]`; a forged caller label never changes the persisted values.

## payload-weight — Low — Haul payload arithmetic hardcodes 56 lb/bu for every grain

**Evidence.** `engine/crop-haul.ts:80-89` derives payload bushels with `DEFAULT_BUSHEL_WEIGHT_LB` (56) from `engine/elevator.ts:39`; `engine/scheduler/index.ts:450-465` and `tools/registry-work-order-activation.ts:584-600` use the same constant. Soybean loads are quoted at 60 lb/bu in `engine/elevator.ts`, so a nominally legal 25-short-ton soybean load is 7% overweight in pounds.

**Impact.** Haul payload arithmetic hardcodes 56 lb/bu for every grain. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Thread the lot's `testWeight` (or crop default) through `haulingLoadGate` and `haulingComplianceVerdict` instead of the single constant, and gate on the heavier figure.

**Positive regression.** A 25 t soybean load is rejected when its 60 lb/bu weight exceeds the published GVW/axle cap.

**Negative regression.** A corn load at 56 lb/bu is accepted unchanged at the same bushel count.

## odom-drift — Low — Design doc says the 500 km odometer is realism-only; source runs it in every ruleset

**Evidence.** `lat.md/machinery-labor.md:15,60` state `applyMachineOdometer` remains `realism_v1`-only. Source `engine/machinery-system.ts:518-522` calls `applyMachineOdometer` at every Night tick and `:1460-1485` has no ruleset gate, so `accumulateMachineOdometerKm` (`engine/machinery.ts:1788-1801`) stamps `odometerKm` under `standard` too.

**Impact.** Design doc says the 500 km odometer is realism-only; source runs it in every ruleset. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Update the two prose lines in `lat.md/machinery-labor.md` to match the live Night pass; no source change is needed because the wider accumulation is what makes the advertised 500 km clock reachable.

**Positive regression.** A `standard` run with 50 field-work hours reports `odometerKm≈500` and `machineServiceOverdue` true.

**Negative regression.** A zero-work season reports no odometer seam and no phantom service notice.

## auction-fee — Low — The 7,500¢ fee is charged on a failed settlement, not when relisting

**Evidence.** The prompt text says `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:222-246` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369+`) explicitly posts nothing, matching `lat.md/machinery-labor.md:60`. The economic amount is still charged once per failed sale, but at a different action.

**Impact.** The 7,500¢ fee is charged on a failed settlement, not when relisting. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Keep the source behaviour and correct the prompt/design wording; if the prompt is authoritative, move the posting from `:222-246` to the relist handler and add a `feeAlreadyPaid` guard.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.

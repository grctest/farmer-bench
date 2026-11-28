# Findings and fixes — Grain truck + trailer (25 short tons) (`grain_truck_25t`)

Every active finding below was re-verified against current `src/farmbench/**` on 2026-11-28 and is labelled **source-verified**. No runtime probe was authorized; no success or failure claim is made about a dispatcher run. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material agent friction; Low = localized schema/document/helper drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| dist-fuel | Medium | Road-haul distance burn is charged once per progress tick, not once per delivered load | source-verified |
| truck-tank | Medium | A newly bought truck is not stamped with its published 300 L tank | source-verified |
| config-obs | Medium | Configured state is written but not published by `get_machinery_status` | source-verified |
| payload-weight | Low | Haul payload arithmetic hardcodes 56 lb/bu for every grain | source-verified |
| auction-fee | Low | The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence) | source-verified |

Counts: Critical 0 · High 0 · Medium 3 · Low 2 (5 active).

## Resolved since the prior audit

- **odom-drift — [NOW FIXED] Doc said the 500 km odometer was realism-only** (committed-artifact). The prior audit cited `lat.md/machinery-labor.md:15,60` as claiming `applyMachineOdometer` was `realism_v1`-only. Current `lat.md/machinery-labor.md:61` (updated 2026-11-28 00:39) states the opposite: `applyMachineOdometer` runs in `createMachinerySystem`'s unconditional Night pass in every ruleset, and the realism-only writer is `engine/machinery.ts#recordMachineDistanceKm` (`:1808-1818`). Source `machinery-system.ts:1501-1530` and `machinery.ts:1788-1801` confirm the doc. No longer an active finding: the documentation now matches the live unconditional odometer pass, so the 500 km service clock is honestly advertised in `standard` too.

## dist-fuel — Medium — Road-haul distance burn is charged once per progress tick, not once per delivered load

**Evidence (source-verified).** `engine/machinery-system.ts:629-664` `roadHaulBurnL` returns `haulDistanceKmForDest(dest) * fuel_l_per_km * truckLoadsForBushels(bushels) * (1+uplift)`; it ignores both the `hours` argument and any `totalDistanceKm`/`remainingDistanceKm` on the order. `engine/scheduler/index.ts:2093-2113` calls `workOrderFuelBurnL` (which delegates at `machinery-system.ts:732-739`) on **each** progressed work-order tick, and `postWorkOrderCosts` posts the litres at `:1694-1719`. A haul spanning three progress ticks therefore debits the full one-way 18 km three times (18.9 L instead of 6.3 L at 0.35 L/km).

**Impact.** Repeated progress ticks multiply distance fuel and its ledger posting; the 300 L tank and cash are drained super-linearly in the number of ticks. Source-derived defect; runtime magnitude not probed.

**Fix (exact symbols).** `src/farmbench/engine/scheduler/work-orders.ts`: add a persistent `chargedDistanceKm` to the work order; in `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` derive consumed km as `totalDistanceKm - remainingDistanceKm - chargedDistanceKm`, charge only the delta, and stamp the charged km so the machinery-system tank draw (`:343-356`) and `scheduler/index.ts` posting share one seam.

**Positive regression.** A single 18 km one-load elevator haul with a 300 L tank lowers the tank by exactly 6.3 L and posts one balanced `fuel`/`inventory` (or `cash`) pair; `odometerKm` advances 18 km once.

**Negative regression.** The same 18 km haul split across three progress ticks lowers the tank by 6.3 L in total (not 18.9 L); a zero-progress tick burns 0 L and posts nothing.

## truck-tank — Medium — A newly bought truck is not stamped with its published 300 L tank

**Evidence (source-verified).** Catalog rows `grain_truck_25t` and `grain_truck_second` carry `fuel_capacity_l:300` and `fuel_l_per_km:0.35` (`catalog/data/equipment.json`). The buy handler stamps a tank only for `kind==='irrigation'` (`tools/registry/machinery.ts:1265-1276`) and for loader-family kit via `loaderFuelStamp` (`:159-174`, which returns `{}` unless `kind==='loader'`). No truck branch stamps `fuelTankL`/`fuelCapacityL`. The opening fleet *is* stamped via `engine/machinery-system.ts#fuelCapacityFor` (`:673-679`) in `engine/scenario.ts`. Consequence: a bought truck reports `inFuelRegime:false` (`machinery.ts:790`), skips the Night tank draw (`machinery-system.ts:328-364`) and cold-soak eligibility (`:318-321`), while scheduler cost posting still charges road distance.

**Impact.** A purchased 25-short-ton truck cannot refuel, cannot be cold-soaked and cannot run out of fuel, yet still incurs distance fuel cash cost; the advertised tank/0.35 L/km loop is only half-live for the acquired unit.

**Fix (exact symbols).** `src/farmbench/tools/registry/machinery.ts` buy (`:1265-1277`) and lease (`:1900-1912`) handlers: extend the catalog-derived stamp beyond `kind==='loader'|'irrigation'` to any row with `fuel_capacity_l > 0`, mirroring `engine/machinery-system.ts#fuelCapacityFor`, and set `winterExposureEligible:true`.

**Positive regression.** A bought `grain_truck_25t` reports `fuelTankL:300`, `fuelCapacityL:300`, `inFuelRegime:true`; an 18 km haul depletes 6.3 L and `refuel` draws from the 2000 L yard tank.

**Negative regression.** A machine whose catalog `fuel_capacity_l` is null (planter, TMR wagon, parlor, bulk tank) receives no phantom tank and `refuel` refuses it with `POWER_UNIT_REQUIRED`.

## config-obs — Medium — Configured state is written but not published by `get_machinery_status`

**Evidence (source-verified).** `configure_machine` persists `configure.{attachmentId,headerId,implementWeightKg,installedOptions,ballastKg,tyrePressureKpa}` (`tools/registry/machinery-configure.ts:500-535`) and the buy handler persists `configure.implementWeightKg`/`installedOptions` (`machinery.ts:1249-1260`). The status projection at `tools/registry/machinery.ts:755-867` exposes `attachmentId`, `headerId`, catalog `payloadTons` (`:848-851`) and `catalogResaleAnchorCents` (`:854-857`) but no `configure` block and no `installedOptions`. `buildObservation` (`engine/observe.ts:2377+`) likewise omits them.

**Impact.** An agent cannot read back trailer/ballast/tyre/option state it paid for, so misconfiguration is discoverable only by rejection; options and implement weight are hidden state.

**Fix (exact symbols).** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` status data map (`:855-867`): add `configure: machine.configure ?? null` and `installedOptions: machine.configure?.installedOptions ?? []`; mirror both keys in `src/farmbench/engine/observe.ts#buildObservation`.

**Positive regression.** A configured unit reports its exact persisted `configure` block and `installedOptions` on the next `get_machinery_status` call, and a compaction/weight consequence can be verified before work.

**Negative regression.** An unconfigured unit reports `configure:null` and `installedOptions:[]`; a forged caller label never changes persisted values.

## payload-weight — Low — Haul payload arithmetic hardcodes 56 lb/bu for every grain

**Evidence (source-verified).** `engine/crop-haul.ts:80-91` derives payload bushels and load pounds with `DEFAULT_BUSHEL_WEIGHT_LB` (56) from `engine/elevator.ts:39`; `engine/scheduler/index.ts:454` and `tools/registry-work-order-activation.ts:588-592` use the same constant for GVW/axle gates. `engine/elevator.ts:38` notes soybean loads use 60 lb/bu, so a nominally legal 25-short-ton soybean load is ~7% overweight in pounds and passes the axle/GVW gate.

**Impact.** Compliance gate understates soybean load weight; a real overload can be silently hauled. Source-derived compliance drift; runtime magnitude not probed.

**Fix (exact symbols).** `src/farmbench/engine/crop-haul.ts#haulLoadGate`, `src/farmbench/engine/scheduler/index.ts#haulingComplianceVerdict` and `src/farmbench/tools/registry-work-order-activation.ts`: thread the lot `testWeight`/crop default through in place of `DEFAULT_BUSHEL_WEIGHT_LB` and gate on the heavier figure.

**Positive regression.** A 25-short-ton soybean load at 60 lb/bu is rejected with `SPRING_FROST_AXLE_LIMIT`/`GVW_BREACH` when over the published cap.

**Negative regression.** A corn load at 56 lb/bu is accepted unchanged at the same bushel count.

## auction-fee — Low — The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence)

**Evidence (source-verified).** The eight prompts say `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369-465`) posts nothing and returns `relistFeeCents:0`. The tool descriptions at `:33`, `:119` and `:374` state this explicitly, as does current `lat.md/machinery-labor.md:61` (doc updated after the prior audit). The amount is still charged once per failed sale; only the action differs.

**Impact.** An agent following the prompt text cannot predict when the fee is debited; economics are unchanged and no money is minted. Documentation/wording drift, not a source defect.

**Fix (exact symbols).** Prefer correcting the prompt wording; if the prompt is authoritative, move the `AUCTION_RELIST_COST_CENTS` posting from `settle_machine_auction` (`machinery-auction.ts:221-270`) into `relist_machine_auction` (`:369-465`) and add a `feeAlreadyPaid` guard so the fee posts at most once.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**

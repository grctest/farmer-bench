# Verification - Potato planter (4-row)

## Method

Source-first audit: read the prompt, then the current catalog row and every named engine/tool symbol in the tree; follow each helper to a production caller before treating it as an implemented loop. No source, test, catalog, config or lat.md file was modified.

## Sources read

- `src/farmbench/catalog/data/equipment.json` (the entity row and starting fleet), the relevant `crop` catalog JSON, `src/farmbench/catalog/equipment.ts`.
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-completion.ts`, `crop-operations.ts`, `crop-quality.ts`, `harvest.ts`, `storage-logistics.ts`, `infrastructure-assets.ts`, `scheduler/machine-capability.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-order-harvest.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/engine/state/invariants.ts`, `runner/dispatcher.ts`, `observe.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`.
- lat.md design docs (machinery-labor, scheduler, crops, crop-operations, finance, events-markets, tool-catalog, tool-plumbing, land-water, weather, marketing-channels).

## Evidence classes used

- **source-verified** - read directly from the current tree.
- **committed-artifact** - catalog JSON / doc comment.
- **historical** - prior audit notes quoted as context only.
- **runtime-probed** - none: no runtime probe was performed.

## Claims not verified

- Any claim about dispatcher success, profitability or a full-season outcome: these need a seeded run.
- Economic viability for this entity: not established from one seed or the reference.

## Runtime probes not performed

No `bun test`, full check chain or live model provider was run; no fixed-seed public-dispatcher probe was authorised. Runtime behaviour is marked "not re-probed" throughout.

## Prior-audit items checked

| Item | Status | Current evidence |
|---|---|---|
| COMMON-06 (recommendationId absent from buy_machine schema) | Resolved | `src/farmbench/tools/input-schema-fallbacks.ts` line 946 admits `recommendationId` with the snake_case alias. |
| COMMON-08 (lay-up is a silent Night no-op) | Resolved | `lay_up_machine` returns NO_COVERED_STORAGE/SHED_FAILED/SHED_FULL and posts one 8,500 c line (`registry/machinery-logistics.ts` 1394-1470). |
| Invariants only at effect/tick boundaries | Resolved | `assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`. |
| F-EQ-02 (odometer only in realism ruleset) | Resolved | `applyMachineOdometer` runs unconditionally in `createMachinerySystem` (every phase). |
| COMMON-03 alias / lead-window refusal / [crop] scope gate | Resolved | `latePlantingWindowVerdict`, `liftingWindowRefusal`, CROP_SCOPE_MISMATCH are live in `registry/machinery.ts` and `scheduler/machine-capability.ts`. |
| PLANTER-01 (order rate is catalog ac/h) | Still open (Low) | Condition scaling remains in the scheduler, not the order quote. |

## Uncertainty

Line numbers cite the current tree at audit time. Shared-engine findings (cold wear multiplier, six-night cap) apply to the whole fleet and are reported per entity with the same location.

## Enhancement pass

Re-verified source-first against the current tree. No runtime probe was run; if one is ever run the fixed setup is seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

**Re-verified claims**

- Catalog row `potato_planter_4row`: `equipment.json:837-862` - purchase 2,600,000, used 1,365,000, lease 58,500, lead 28, required power 150 hp, width 3 m, 3 ac/h, capability `plant`, scope `[potato]`, `working_speed_kph: null` (source-verified).
- `travelSpeedKphFor` / `FALLBACK_TRAVEL_SPEED_KMH`: `machinery.ts:782, 790-801` (source-verified).
- Order quote vs scheduler scaling: `registry-work-orders.ts:986-997`; `scheduler/index.ts:1028-1034`; `machineWorkRateFactor` `machinery.ts:374-381` (source-verified).
- Cold wear: `COLD_WEAR_MULTIPLIER = 4` `machinery.ts:181`; `machinery-system.ts:449-450` (source-verified).
- Cold exposure attenuation: `machinery-system.ts:2574-2582`; per-night cap `machinery.ts:1525-1542` (source-verified).
- Automatic lay-up: `machinery-system.ts:2404-2407, 2457-2498` (source-verified).
- Acquisition/lease/used: `equipment-acquisition.ts:53, 107`; `registry/machinery.ts:1142-1181`; `USED_MACHINE_CONDITION` `machinery.ts:639` (source-verified).
- Calibration: `CALIBRATION_KINDS` `calibration.ts:47-60`; interval 365 at `:87`; `planterSeedErrorPct` `:335-337`; consumed at `crop-completion.ts:909-920`; canola-only final stand `:1006-1009` (source-verified).
- Potato catalog: `potato.json` `typical_final_stand_fraction: null`, `nitrogen_reference_lb_ac: 200` (source-verified).
- Fuel: `FUEL_TANK_RESERVE_L` `machinery.ts:1298`; `fuelBurnAgainstReserve` `:1399-1414`; `machineFuelBurnL` `:1458-1489`; `deliveredFuelPriceCentsPerL` `:1276-1287` (source-verified).
- Wear/service/repair/resale: `applyMachineWear` `machinery.ts:276-306`; service interval `:252`; distance `:642`; `machineMaintenanceCostCents` `:267-273`; `runScheduledMaintenance` `machinery-system.ts:2614`; `repairQuoteCents` `:1025`; `repairDowntimeDays` `:994`; `repairToolEntries` `machinery-repair.ts:44`; `completeReadyRepairs` `machinery-system.ts:1034`; `resaleValueAtCondition` `machinery.ts:488`; `auctionRealisedGrossCents` `:1822`; auction constants `:1689-1691` (source-verified).

**Not re-verifiable from source**

- Dispatcher success, profitability and repeatability of a full 365-day potato-planter season (no runtime probe authorised).
- Whether the 8 kph fallback or 3 ac/h catalog figure matches a real machine's measured performance (catalog provenance is estimate/low).

**Queries used (read/grep/glob only, no lat CLI)**

- `grep COLD_WEAR_MULTIPLIER|FALLBACK_TRAVEL_SPEED_KMH|travelSpeedKphFor|machineColdExposureLossPct|coldStartFailureRisk|USED_MACHINE_CONDITION|machineWorkRateFactor|breakdownHazard|machineGrounded|GROUNDED_CONDITION|machineLaidUpForYear|ATTACH_SWITCH_HOURS|...` over `src/farmbench/engine/machinery.ts`.
- `grep applyMachineColdExposure|applyMachineLayUp|MACHINE_LAY_UP_COST_CENTS|applyCalibrationConsequences|runScheduledMaintenance|completeReadyRepairs|createMachinerySystem|applyMachineOdometer` over `machinery-system.ts`.
- `grep CALIBRATION_KINDS|CALIBRATION_INTERVAL_DAYS|planterSeedErrorPct|UNCALIBRATED_SEED_ERROR_PCT` over `calibration.ts`; `grep acresPerHour|acres_per_hour` over `src/farmbench`.
- `read equipment.json:825-862`; `read machinery.ts:150-399, 760-819, 1480-1619`; `read machinery-system.ts:2310-2609`; `read crop-completion.ts:900-1019`; `read scheduler/index.ts:990-1069`; `read registry-work-orders.ts:860-1019`.

**Evidence-class summary**

- source-verified: all five findings and every re-checked stage claim.
- committed-artifact: catalog JSON literals (provenance estimate/low).
- runtime-probed: none.
- historical: none relied on.

**Line drift (not material)**

Several cited line numbers have drifted by a few lines while the symbols resolve unchanged: `CALIBRATION_KINDS` is now `calibration.ts:47` (stage 05 said 51); `CALIBRATION_INTERVAL_DAYS` is `:84` (said 90); `potatoExcessNitrogenGradeFactor` is `crop-quality.ts:118` (said 117); `repairToolEntries` is `machinery-repair.ts:44` (said 43); `CROP_SCOPE_MISMATCH` is `machine-capability.ts:546, 818` (stage 03 said 541, 818). No claim changes.

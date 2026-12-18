# Verification - irrigation and water equipment

## Method

Source-first reading of `src/farmbench/**` (registry → handler → engine mutation
→ scheduler/Night → observation → recovery → buyer/disposal → ledger/NAV),
cross-checked against the `lat.md/**` design docs, `README.md`, `CHANGELOG.md`,
the catalog JSON and the prior audit in this folder. No runtime was re-probed.

## Probe authorization

**None.** No probe was authorized in this run. No test, lint, typecheck,
`lat check`, full check or live model provider was executed. Every result below
is source-derived or committed-artifact; none is runtime-probed.

## Source-derived checks

| Check | Authority | Result |
|---|---|---|
| Pivot catalog identity | `catalog/data/equipment.json` (`irrigation_pivot`) | T2 self-propelled, 12 L/h, 100 L tank, 28-day lead, 12,000,000c, used/lease null, capabilities `irrigate_run`/`winterise_irrigation` |
| Pivot is a machine, not a structure | `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `MachineSchema` | Confirmed; purchased id from `core/ids.ts#nextMachineId` |
| Water system is a structure | `engine/scenario.ts#STRUCTURES` | id `water_system`, condition 70, resale 500,000c |
| Well/pump are infrastructure kinds | `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | Confirmed; not opening (`OPENING_INFRASTRUCTURE` = grain_bin, silo) |
| Irrigation order gate | `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` | Failed well/pump, feasibility, setback |
| Feasibility authority | `engine/water-rights.ts#checkIrrigationFeasibility` | Burst, right/expiry, saturation, wilting, acreage, annual volume, well capacity |
| Settlement authority | `engine/water-rights.ts#applyIrrigateCompletion` | Writes water, zones, `usedMl`, events, energy posting; does not check pump infrastructure |
| Zone-scope dilution | `applyIrrigateCompletion` + `variable-irrigation.ts#settleVariableIrrigation` | All zones settled for a partial order (FB-11-01) |
| Burst physical gate | `water-rights.ts#applyBurstFromField`, `#burstActive`, `#PIPE_BURST_IRRIGATION_CODE` | Shared by order gate and completion |
| Burst billing once | `agronomy.ts` stamp + `agronomy-charges.ts#settleAgronomyCharges` (once key) | Once per field-year |
| Burst spill cleanup caller | `water-operations.ts#clearBurstWithSpillContainment`, `#applyBurstSpillContainmentIfEnabled` | No caller outside the file (FB-11-04) |
| Winterisation stamp | `water-rights.ts#applyWinteriseCompletion`, `#winterisationStatus` | One writer; annual |
| Winterisation fee | `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` | Posted at booking; guard is the completion stamp (FB-11-09) |
| Pivot service reaches settlement | `water-operations.ts#servicePivot` → `field.pivotUniformityPct` → `pivotUniformityFactor` in `applyIrrigateCompletion` | Confirmed |
| Free pivot service | `tools/registry/field-work.ts` `inspect_pivot` `service: true` | Writes 95 with no posting (FB-11-10) |
| Frost guard writer and reader | `water-operations.ts#advanceWaterOpsNight` (writer), `agronomy.ts` (`today − 1`), `crop-kill-gates.ts`, `crop-zones.ts` | One-night-late quality multiplier (FB-11-02) |
| Night system order | `engine/tick.ts#CANONICAL_SYSTEM_ORDER` | scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, ... |
| Water-ops Night caller | `engine/labor-system.ts#runNightDomainPasses` (line 546) | Runs inside labor, after agronomy |
| Weather regime in water ops | `water-operations.ts#waterSystemStatus`, `#advanceWaterOpsNight`, `#checkStockWater` | `dailyWeather(seed, day)` only (FB-11-05) |
| Regime-aware resolver exists | `weather.ts#weatherForStateRead` | Yes, used elsewhere |
| Pump-after-dispatch exposure | `infrastructure-assets.ts#applyPumpDependentOrderExposure` | Notice only; no pause or settlement gate (FB-11-03) |
| Stock-water pump/well gate | `water-operations.ts#waterSystemStatus` | Pump only (FB-11-07) |
| Absent structure supply | `waterSystemStatus` | Returns raw reserve when structure absent (FB-11-06) |
| Water system sale | `tools/registry/structures.ts#structureInUse`, `sell_structure` | Not treated as in use |
| Drought outlet gate | `water-rights.ts#droughtOutletLotBlock`, `#resolveDroughtOutlets` | `payableMultiplier` only in advisory responses (FB-11-08) |
| Caller water inputs | `water-rights.ts#WATER_CALLER_INPUT_HANDLING`, `#resolveIrrigationCallerInputs` | Echoed/refused; persisted wins |
| Caller setbacks | `tools/registry/water.ts#set_field_setbacks` | Caller values persisted (FB-11-12) |
| Water-right readout | `tools/registry/water.ts` `get_water_status` | Ignores curtailment/allocation (FB-11-13) |
| Water-right NAV | `scoring.ts#waterRightCapitalCents` | 1,000c/acre, expiry-gated |
| Structure NAV | `scoring.ts#structureNavBasisCents` + condition write-down | Condition-priced |
| Infrastructure NAV | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | Registration cost × condition, failure write-down |
| Ledger invariants | `engine/state/invariants.ts#assertStateInvariants` | Cash = ledger, `usedMl <= annualLimitMl`, well capacity > 0 |
| Pivot fire path | `machinery-system.ts#rollMachineFireIgnition`, `#settlePivotFireExposure`; `emergency-response.ts#settleMachineFireCleanupsAtNight` | Live |
| Sensor drift | `sensor-irrigation.ts#accrueSensorDrift`, `#advanceSensorDriftNight` (called in `machinery-system.ts`), `#recalibrateSensor` | Live; advice only |
| VRI bounds | `variable-irrigation.ts#MAX_VRI_ZONES`, `#setVariableIrrigation` | 6 zones, 0.5-1.5, duplicates refused |

## Replay and year-boundary assertions (not executed)

These are the exact assertions a future authorized minimal probe should run;
they are recorded as assertions, not results:

1. **Replay**: dispatch `irrigate_field` twice with the same `callId` and
   content → the second call is idempotent, `usedMl` and cash move once.
2. **Burst replay**: induce a Night burst, call `repair_burst_pipe` twice →
   ledger `repairs` debit is 65,000c once, second call `chargePosted: false`.
3. **Year boundary**: carry `burstUntilDay`, an expired right, sensor drift and
   structure condition across day 365 → no field/machine/asset reset;
   `usedMl` resets only at the next irrigation; expired right refuses with
   `WATER_RIGHT_EXPIRED` at completion.
4. **Winter stamp**: a year-0 winter stamp does not suppress the year-1 burst
   check after day 280.
5. **Zone scope**: 30 mm on 10 of 40 acres → only the named zone gains 30 mm,
   field mean gains 7.5 mm, `usedMl` equals 10-acre volume.
6. **Frost same-night**: arm and resolve on the same Night → the guard is
   consumed that Night and cannot lower thermal quality below the unguarded
   verdict.
7. **Pump after dispatch**: fail the pump mid-order → completion adds no water
   and posts no energy until repaired.
8. **Drought outlet**: severity 1 → every outlet pays the docked multiplier,
   not the full grade price.

## Explicit non-re-probed statements

- No seed-1/2/3 run was executed; no 730-day carryover run was executed.
- No `realism_v1` zone/grid water-drift run was executed.
- No golden/reference artifact was regenerated or compared at runtime.
- No claim of runtime reachability, exact seeded weather or exact probed NAV is
  made in this audit.

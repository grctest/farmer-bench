# Stage 9 — Harvest execution and quality grading (`sorghum`)

Gate result: **Partially functional**. Header scope accepts sorghum, combine settings/loss and integer lot creation are wired, but test weight can exceed the published 56 lb/bu basis and the harvest grade gate is generic.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| Corn header `crop_scope` lists `sorghum`; `headerCoversCrop` returns true | `equipment.json:710`; `src/farmbench/engine/machinery.ts:527-531` | source-verified | Reachable, Effective |
| Header binding/activation uses crop scope; mismatch fails at order creation/activation | `registry-work-order-activation.ts:837`, `registry/machinery-configure.ts:125,143`; CHANGELOG committed-artifact | source-verified | Executed |
| `checkMachineConfigure` and `COMBINE_SETTING_WINDOWS` bound concave/fan/ground speed | `machinery.ts:1061-1077`; `registry-work-order-activation.ts:852` | source-verified | Executed |
| `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss` | `src/farmbench/engine/harvest.ts:189`, `machinery.ts#crackedGrainDockPct`, `machinery-system.ts:736,789` | source-verified | Effective |
| `headerMismatchOutcome`, `rockIngestionOutcome`, `applyHarvestDowntime` | `harvest.ts:280,343,357` | source-verified | Effective |
| `harvestToInventory` mints a graded lot with integer quantity | `harvest.ts:418`; caller `crop-completion.ts:1152-1185` | source-verified | Executed, Settled |
| 110 bu/ac ceiling bounds potential yield | `sorghum.json:59-62`; `yieldPotential` `yield.ts:17-25`; `crop-completion.ts:580,868-872` | source-verified | Effective |
| 56 lb/bu basis is the band centre but realized test weight ranges 54–60 (can reach 60) | `grain-handling.json:133`; `crop-quality.ts#grainTestWeightBand:864-883` | source-verified | Effective |
| 18% severe-moisture gate enforced on `sell_spot` | `registry/markets-tool-sell-spot.ts:298-324` | source-verified | Effective |
| `harvestIntakeCeiling` (dryer/elevator/wet-bin overflow) has **zero callers** | `src/farmbench/engine/elevator.ts:896` | source-verified | Effective |

## Full trace

1. **Public tool/action + schema.** `create_harvest_work_order` carries `fieldId`, `cropId`, `headerId`, `machineId`, `operatorId`, `cylinderConcaveMm`/`concaveClearanceMm`, `fanRpm`/`fanSpeedRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `zoneId`/`zones[]`. Aliases normalized via `TOOL_ARG_ALIASES`/`normalizeToolArgKeys` (`registry-types.ts:206-282`).
2. **Registration/availability.** Single registration for harvest work-order verb; `configure_machine` separate. `availableToolsForState` enforces phase/capacity; header binding at activation.
3. **Handler.** `createHarvestWorkOrder`/`maybeActivateCropWorkOrder` validate `headerCoversCrop(found.crop_scope, order.effectData.cropId)` and `checkMachineConfigure` (`registry-work-order-activation.ts:837,852`), returning `workOrderId`/`enablingTool` when resources cannot bind.
4. **Engine mutation.** `applyCropWorkOrderCompletion` computes `combineLoss` and `combineQuantityFactor`, `crackedDowngrade`, `grainTestWeightBand`, then `harvestToInventory({...grade, moisturePct, testWeight, valueCentsPerUnit, harvestReport})` (`crop-completion.ts:1148-1185`); `settleCropNutrientsAtHarvest` debits the soil pool with an overdraw cap (`:873`).
5. **Scheduler/Night caller.** `createSchedulerSystem` (`systems.ts:166`) runs the order; `machinery-system.ts#applyCombineLoss` posts nightly cracked-grain dockage; `market-system.ts` night pass handles intake shrink.
6. **Persisted state + invariants.** `InventoryLot` quantity (integer bu), `grade`, `moisturePct`, `testWeight`, `valueCentsPerUnit`, `dryingFeePaidCents`, `wetHoldingHours`, `originStructureId`; `assertStateInvariants` (`invariants.ts:89`), `safe-integer` money checks (`core/money.ts#assertNonNegativeInteger`).
7. **Observation/alert.** `get_inventory`/`get_lot`, `get_field_status` with harvest moisture forecast; `WORK_ORDER_REASSIGNED`/breakdown alerts.
8. **Ledger/NAV settlement.** Lot value books `450 * settledValueFactor` as cost basis; no cash until sale; shrink/loss reduces bushels.
9. **Exact symbols.** `harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#combineSettingsInBounds`, `#headerMismatchOutcome`, `#rockIngestionOutcome`, `machinery.ts#headerCoversCrop`, `#checkMachineConfigure`, `#COMBINE_SETTING_WINDOWS`, `crop-quality.ts#grainTestWeightBand`, `elevator.ts#harvestIntakeCeiling` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed/Settled:** pass — real header binding, loss, integer lot, rollback-safe completion.
- **Effective:** partial — test weight band and generic grade ceiling drift from sorghum's published values; intake ceiling unwired.
- **Observable/recoverable:** pass.
- **Repeatable/economical:** technically pass; profitability not shown.

Stage verdict: **Partially functional** — execution is real; identity-specific grade/test-weight fidelity is incomplete. Findings F-02, F-11, F-13 (merged into F-02).

# Gate 1 — Triggerable and reachable

**Gate verdict: PASS for planting, calibration, wear, breakdown, repair and
replant; FAIL for seed-lot contamination and implement cleaning.**

## Per-asset verdict

| Asset | Triggerable? | Public path and source |
|---|---|---|
| `planter_8row` | Yes (opening fleet) | `configure_machine` attaches it to a tractor; `plant_field` creates the order; `activate_work_order` binds through [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]]; `calibrate_equipment {kind:'planter'}`; `repair_machine`. |
| `planter_16row` | Yes after acquisition | `buy_machine`/`lease_machine` require T2 qualification ([[src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor]]); 150 hp tractor required. |
| `potato_planter_4row` | Yes after acquisition | Same; `crop_scope: ['potato']` enforced only when this planter is the bound implement. |

## Reachable consequence triggers

- Omit planter calibration: [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]]
  folds `planterSeedErrorPct` (12%) into population and the uneven-emergence
  penalty into seed quality; `PLANTER_UNCALIBRATED` notice fires from
  `applyCalibrationConsequences` (plant orders are exempt from the early
  `continue`).
- Wrong depth / population / down-force / plate / meter: accepted by
  `plant_field` within bounds and priced at completion
  ([[src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor]],
  [[src/farmbench/engine/timing-curves.ts#planterDepthFactor]],
  [[src/farmbench/engine/timing-curves.ts#populationYieldFactor]]).
- Cold / wet soil, frost, late window, saturated field, traffic override:
  gated or priced in [[src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder]].
- Breakdown / structural failure: same shared machinery path as tractors
  ([[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]).
- Replant: `failedStand`/`replantRecommended` plus `replant: true`; quote from
  [[src/farmbench/engine/timing-curves.ts#replantEconomics]].

## Not reachable

- **Seed-lot contamination.** [[src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind]]
  and `SeedLotState.contamination` exist; readers
  [[src/farmbench/engine/crop-completion.ts#seedLotContaminationShare]] and
  [[src/farmbench/engine/crop-completion.ts#seedLotExitGate]] exist; but no
  source writes the stamp and `seedLotExitGate` has no caller.
- **Implement cleaning.** [[src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry]]
  is not registered and `implementFoulingPct`/`implementCleaningGate` have no
  callers.
- **Machine spill.** No caller of [[src/farmbench/engine/machinery.ts#recordMachineSpill]];
  the generic waste `record_spill` tool writes a different record.

## Evidence

Source-verified; catalog rows committed-artifact. Runtime-probed: none.

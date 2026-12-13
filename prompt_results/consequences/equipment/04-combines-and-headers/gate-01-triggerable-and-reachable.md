# Gate 1 — Triggerable and reachable

**Gate verdict: PASS for harvest, header mismatch, settings loss, moisture, stone damage, breakdown and repair; FAIL for grain-tank-full on the opening combine, rock-trap engagement, grain-path cleanout, boom/machine spill.**

## Per-asset verdict

| Asset | Triggerable? | Path |
|---|---|---|
| `combine_class7` | Yes (opening) | `start_work_order`/`harvest` order → `activate_work_order` → `machineCapabilityVerdict`; `configure_machine` combine settings; `calibrate_equipment {kind:'combine'}`; `repair_machine`. |
| `combine_class9` | Yes after acquisition | T2 qualification ([[src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor]]), 35-day lead. |
| `grain_header_20ft` | Yes (opening) | Combine-mounted header; crop scope for soybean/wheat/oats/barley/canola/dry-bean; `configure_machine headerId`. |
| `corn_header_8row` | Yes (opening) | Same for corn/corn_early/sorghum/sunflower. |

## Reachable triggers (source-verified)

- Wrong header / crop: `headerMismatchAtOrder` and
  [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]]
  (`IMPLEMENT_INCOMPATIBLE`), or an acknowledged `mismatchOverride` priced at 18%
  loss + 5% dockage ([[src/farmbench/engine/harvest.ts#headerMismatchOutcome]]).
- Extreme settings: `configure_machine` bounds and
  [[src/farmbench/engine/harvest.ts#combineLossFromSettings]].
- Wet/late harvest: [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]],
  [[src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct]],
  sprout and DON stamps.
- Stones: [[src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct]] and
  stone-damage roll in [[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]].
- Rock ingestion: `rockIngestionOutcome` posts 25,000c and 2-day downtime when
  stones are present and the trap is not engaged.
- Breakdown/header break/fire/repair/sale: shared machinery paths.

## Not reachable / inconsistent

- **Grain tank on the opening combine:** `buildStartingState` stamps fuel
  capacity but not `grainTankCapacityBu`/`grainTankBu`
  ([[src/farmbench/engine/scenario.ts#buildStartingState]]), so the
  `GRAIN_TANK_FULL` gate and `unload_grain` are inert for `combine_class7`.
  Purchased combines do get the seam ([[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]]).
- **Rock trap:** no tool or opening state writes `machine.rockTrap.engaged` or
  `effectData.rockTrapEngaged`.
- **Grain-path cleanout:** `recordGrainPathCleanout` has no caller and the harvest
  mint does not pass `grainPathCleanoutMet`
  ([[src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor]]).
- **Machine spill:** no caller of [[src/farmbench/engine/machinery.ts#recordMachineSpill]].

## Evidence

Source-verified; catalog committed-artifact.

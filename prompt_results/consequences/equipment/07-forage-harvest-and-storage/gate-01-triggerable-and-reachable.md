# Gate 1 — Triggerable and reachable

**Gate verdict: PASS for cut/cure/bale/storage/combustion/testing/feed-cover; FAIL for cleaning and machine spill.**

## Per-asset verdict

| Asset | Triggerable? | Path |
|---|---|---|
| `baler_hay_equipment` | Yes after acquisition | `buy_machine` (7-day lead), attach to a ≥75 hp tractor, `manage_forage` bale actions ([[src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries]]), completion in [[src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion]]. |
| `forage_cutter` | Yes after acquisition | Same; `mow_forage`/`rake_forage`/`terminate_cover`/`harvest`; crop scope `alfalfa`, `cover_mix` enforced by [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]]. |
| `roller` | Yes after acquisition | `roll` operation through the till/roll completion path. |
| `mulcher` | Yes after acquisition | `mulch`/`terminate_cover`; completion in [[src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion]]. |

## Reachable (source-verified)

- Cut window advisory and rain-on-window curing: [[src/farmbench/engine/forage.ts#forageCutWindow]], `advanceCuring` in [[src/farmbench/engine/forage.ts#advanceForageNight]].
- Wet baling refusal and combustion risk: [[src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT]], [[src/farmbench/engine/forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE]].
- Storage rot and capacity: [[src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE]], [[src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG]].
- Wet-bale sale block: [[src/farmbench/engine/forage.ts#forageLotSaleBlockReason]] consumed by `sell_forage` in [[src/farmbench/tools/registry/markets.ts]].
- Lab test and RFV: [[src/farmbench/engine/forage.ts#testForageLot]], `FORAGE_TEST_TURNAROUND_DAYS = 3`.
- Feed cover and emergency feed: [[src/farmbench/engine/forage.ts#forageCoverDays]], [[src/farmbench/engine/forage.ts#forageBudgetClosure]].
- Drought wither and pasture: [[src/farmbench/engine/forage.ts#witherGrazedForage]], [[src/farmbench/engine/forage.ts#setPastureAcres]].
- Bale block requeue + cost reversal: scheduler `isForageBaleBlockedResult` path.
- Wear/failure/repair/calibration/fire: shared machinery paths.

## Not reachable

- **Implement cleaning:** [[src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry]]
  is not registered; fouling helpers have no caller.
- **Machine spill:** no caller of [[src/farmbench/engine/machinery.ts#recordMachineSpill]].
- **Mulcher calibration debit:** [[src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct]]
  has no caller and `applyCalibrationConsequences` has no mulcher branch.
- **Dust cleanup:** [[src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure]]
  has no caller.

## Evidence

Source-verified; catalog committed-artifact.

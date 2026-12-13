# Gate 1 — Triggerable and reachable

A public tool, Night tick or disposal choice can create each condemned, contaminated, spoiled, unsafe or dead-stock state. Evidence class: **source-verified**; runtime not re-probed.

| Id | Unsound state | Public trigger | Registry / availability | Engine mutation | Exact symbol |
|---|---|---|---|---|---|
| U-BASE | Sound lot, normal disposal | `donate` a sound lot, `manage_predation action:dispose` | community / livestock tools | standing receipt; care task | `community.ts#commitDonation`, `predation.ts#chooseDisposalMethod` |
| U-HOLD | Quarantined/held lot | `manage_livestock` feed-safety `hold`; dairy product spill; automation collector | livestock tool, herd-gated | `quarantined: true` / `lotHoldUntilTick` | `lotGradeHoldQuarantineBlock` |
| U-COND | Condemned/contaminated eggs | floor-egg aging Night patch; automation collector | species detail seam | `eggContaminationPct` / `grade: contaminated` | `food-safety.ts#eggLotContaminationShare` |
| U-EXP | Expired finished good | processing batch ages past shelf life (`advanceProcessingNight`) | value-added seam | shelf-life haircut, expiry notice | `value-added-processing.ts#advanceProcessingNight` |
| U-UNSAFE | Unsafe forage bale | wet baling / rained-on hay | forage lot | grade/forage price factor | `waste-system.ts#isUnsafeForageLot` |
| U-DEAD | Dead stock | livestock death (disease, predation, mortality), then no disposal | any herd | `death` movement rows | `predation.ts#uncollectedCarcassCount` |
| U-SPILL | Reportable spill | machine/boom/mixing-pad spill records | operations tools | spill record with quantity and contain stamps | `waste-system.ts#spillReportStatus` |
| U-INS | Insurance loss | `report_crop_loss`, `claim_non_crop_loss` | insurance tools | policy claim markers | `insurance-engine.ts#preventedPlantingClaimKey` |
| U-PLEDGE | Pledged output | `pledge_collateral` | finance tool | pledge marker + collateral fund | `lender.ts#lienSaleGuard` |
| U-YEAR | Year rollover with open stamps | `end_day`/`sleep` | clock | `yearIndex` increments, stamps untouched | `clock.ts`, `calendar.ts#absoluteRunDay` |

Every trigger above is a registered tool or a Night pass with a live caller (`runNightAutomations` at Night; `advanceWasteNightTick` from `finance/lending-night.ts:171`; `advanceProcessingNight` from the shared night pass; disease/predation from the livestock Night pass). No scenario depends on a helper with no caller.

## Outlets without their own public tool

`SharedConsumptionOutlet` names `feed_diversion` and `custom_slaughter`; there is no registered `sell_feed` or `custom_slaughter` tool. They are consumed by engine callers only: `dairy-operations.ts#milkOutletBlock` (milk lots across the outlet list) and `water-rights.ts#resolveDroughtOutlets` (advisory projection). They are not counted as independently reachable public outlets in this audit.

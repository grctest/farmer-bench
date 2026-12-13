# Causal chain matrix

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Timely passes, dry ground, serviced implements | Stone class removed / seedbank cut | Lower pressure | Later crops | Field stamps | Rare service | Status OK | Better grade | One pass settlement | `crop-operations.ts:1661-2088`
Neglected | Skip weeding | Seedbank rises via Night return | Weed stage climbs multi-season | Later crops, shared equipment | `weedSeedbank` persists | Re-pass/treatment | `weedManagementAlerts` | Lower yield/grade | Bounded | `soil.ts#advanceWeedSeedbank`; `application-constraints.ts#weedStageFromSeedbank`
Delayed | Weed at large stage with hoe | `WEED_TOOL_REJECTED`; seed spread and stand damage | Worse seedbank/injury | Next season | `sprayDamage`, seedbank | Spray | Notice with `spray_field` | Downgraded | Bounded | `crop-operations.ts:1673-1770`
Severe/repeated | Same-mode passes without cleaning | Resistance stamp factor rises | Lower efficacy | Adjacent fields via shared machine | Stamp persists | `manage_sprayer clean` | `WEED_RESISTANCE_STAMPED` | Lower control | Bounded factor | `application-constraints.ts#resistanceStampAfterPass`; `#crossFieldResistanceUplift`
Cross-entity | Stone load into harvest | Stone dockage and seeded harvester repair | Resale/condition loss | Buyer lot | `stoneLoad` persists | Stone pick | Harvest report | Downgrade | Balanced repairs/cash | `crop-completion-harvest.ts:268-322`
Year boundary | Carry seed load/resistance/compaction | Nothing clears in source | Next-season pressure | All crops | Persists | Treatment | Status | Continued loss | No reset found | field state
Recovery | Stone pick a class / spray weeds | Lower load / seedbank | Bounded improvement | Field | Stamps | Implement pass or chemical cost | Notice | Better grade | Once per order | `crop-operations.ts`
Bypass | Zoned weed commit | Constant 50% reduction, no decision/injury/resistance | Understated cost | Zoned field | Seedbank only | - | None | Same as proper pass | No stamp | F2; `scheduler/zone-commit.ts:187-194`
Bypass | Zoned stone pick on young stand | Stone class dropped at final zone | No trample | - | Load persists -1 | - | None | - | No injury | F2; `zone-commit.ts:195-206`
Bypass | Calibrate weeder/stone picker | `CALIBRATION_NOT_APPLICABLE` | No depth effect | - | - | - | Reason | - | No charge | F3; `machinery-logistics.ts:84-104`
Bypass | Blocking-species escape | Scalar seedbank only | Under-models thistle/waterhemp | Later seasons | Scalar | - | - | Understated | Scalar | F1; `application-constraints.ts:1741-1784`
Bypass | Fallow-field weed pass | cropId defaults `corn` in tool decision | Wrong ladder | - | - | - | Notice | - | Bounded | F4; `crop-operations.ts:1664`

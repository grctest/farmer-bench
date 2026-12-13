# Gate 3 — Progressive and bounded

Decay, carcass deadline, duty/notice fines and uncovered obligations worsen under published clamps, in integer cents, with bounded retention. Evidence class: **source-verified**.

| Quantity | Bound / progression | Authority |
|---|---|---|
| Refused-lot disposal | floor 2,500 c, 5 c/unit, cap 50,000 c | `food-safety.ts#lotDisposalCostCents`, `#LOT_DISPOSAL_COST_CENTS`, `#LOT_DISPOSAL_MAX_CENTS` |
| Contaminated egg disposal | flat 2,500 c, once per lot | `food-safety.ts#CONTAMINATED_EGG_DISPOSAL_COST_CENTS` |
| Waste duty bands | 1,500–350,000 c by kind | `waste-system.ts#DUTY_COST_CENTS` |
| Spill penalty | quantity × 500 c, rider-netted, clamped per posting | `waste-system.ts#spillPenaltyCents`, `#pollutionLiabilityCents` |
| Spill liability per posting | ≤ 50,000 c | `waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| Spill liability cadence | one posting per spill per crop year | `waste-system.ts#wasteLiabilityStamp` (**F08-02**: the doc says per tick) |
| Notice-to-comply | 14-day window, then 500 c/day, incremental stamps per day | `#NOTICE_TO_COMPLY_DAYS`, `#NOTICE_TO_COMPLY_DAILY_FINE_CENTS` |
| Dead-stock deadline | 24–72 h from carcass condition severity | `#deadStockDeadlineHours`, `#deadStockConditionSeverity` |
| Dead-stock attractant | `+0.1` per uncollected carcass, capped `+0.5` | `predation.ts#predationRisk` |
| Disposal method factors | predation 0.85/0.9/1, disease 0.75/0.85/1 | `predation.ts#DISPOSAL_METHODS` |
| Insurance coinsurance | pays `sumInsured / (replacement × 0.8)` | `non-crop-insurance.ts#coinsurancePenaltyFactor` |
| Retained egg/floor records | bounded per batch/day | `poultry.ts#FloorEggSeamState`, `FLOOR_EGG_BOUNDS` |
| Unsafe forage disposal | one duty per lot per crop year | `waste-system.ts#chargeUnsafeForageDisposalOnce` |

Progression is monotone in the damaging direction: floor-egg contamination only accumulates until collection, expired goods only lose value, carcass deadlines only age, notice fines only accrue, and the grade ladder only moves down. Money is integer cents at every step (`postLedgerEntry` validates entries; `wasteNightLiabilityAccrualCents` requires safe integers).

## Verdict

Gate 3 passes for bounds. The cadence defect F08-02 means the *accrual* is bounded more tightly in time than documented (one cap per year, not per tick), which is a liability understatement rather than an unbounded path.

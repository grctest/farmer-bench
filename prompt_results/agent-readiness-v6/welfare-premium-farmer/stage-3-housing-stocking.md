# Stage 3 - Housing and stocking

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_herd_guide`, `create_housing`, `move_herd`, `assign_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock` are each registered once. |
| Reachable | pass | Requires herd and (for pasture) a field; `checkHousingCapacity` gates headroom. |
| Executed | pass | `src/farmbench/engine/housing.ts#checkHousingCapacity` returns `HOUSING_FULL`; barn failures remove usable head through `FAILED_BARN_CAPACITY_LOSS_HEAD`; fences/gates refuse pasture assignment. |
| Effective | pass | `HOUSING_GUIDE_MATRIX` prices free-range/confinement trade-offs; `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `#overstockingConditionPenalty`, `#overstockingMortalityUplift` feed the livestock Night tick; `#PADDOCK_REST_DAYS_REQUIRED` 21-day rest and residual limits are enforced by `src/farmbench/engine/grazing.ts#checkRotation`. |
| Observable / recoverable | pass | Capacity and rotation rejections name the constraint and enabling tool. |
| Settled / durable | pass | Assignments persist; grazing records are bounded.
| Repeatable / economical | pass | Rotation cycles repeat. |

## Trace

- Tools: housing and grazing registry entries.
- Registration: `housingToolEntries` and livestock registry.
- Engine: `checkHousingCapacity`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `checkRotation`, `grazePaddock`.
- Night caller: livestock tick applies overstocking penalties.
- Persisted state: housing assignments, grazing records.
- Observation/alert: herd guide and status.
- Ledger/NAV: housing cost, pasture rent.
- Exact symbols as above.

## Notes

No defect found.

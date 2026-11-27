# Stage 8 — Products and quality grading (layer)

Intent: eggs ~0.85/hen/day converted to dozens, range premium persisted, grade from state, withdrawal blocks premium shipment.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 0.85 eggs/hen/day | source-verified | `animals.json layer.daily_product_units_per_head=0.85`; `enterpriseDailyOutput:428-440` uses 0.85 but is an **observation-only** helper (`observe-alerts.ts:2160`). The actual egg lot is created by `registry-livestock.ts#collect` with dozens conversion (`1203-1206`) and `eggLotGrade` persisted (`:1588-1590`). |
| 320¢/dozen | source-verified | `catalog/data/products/livestock.json` `eggs` base_price 320 per dozen. |
| Range premium on sale | source-verified | `eggHousingPremiumMultiplier` from state (stage 2); caller-priced `eggPremium` ignored. |
| Grade persisted | source-verified | `eggLotGrade:805` called in collect handler; sale consumes persisted lot grade. |

## Works
Egg lots carry persisted grade and origin; premium is state-derived; caller cannot override price.

## Broken / missing
`enterpriseDailyOutput` is advisory/read-only — the production accrual is the `collect` tool, not an automatic Night credit. An agent that never collects gets no eggs. This is consistent with "effective" gating but should be explicit in observation.

## Fix
Add an `uncollectedEggs` estimate to the flock observation with the enabling `manage_livestock action:collect product=eggs` tool.

**Regression:** positive 60 hens → 51 eggs/day → 4.25 dozen; negative withdrawal active → collect/sale blocked with code.

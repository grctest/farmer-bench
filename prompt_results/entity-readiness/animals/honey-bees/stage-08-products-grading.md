# Stage 8 — Products and quality grading

**Verdict: Fully functional (source-verified).**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=harvest`, `action=grade`/`honey_grade`, `action=extraction`, `action=storage`, `get_apiary_quality`; `sell_product product=honey_extracted` | `registry-apiary-harvest.ts`, `registry-livestock-sales.ts` | source-verified |
| Reachable | Harvest requires evening phase, not already used today, no colony in withdrawal, capacity margin, and a fit worker (`beeChoreBlocked`) | `harvestApiaryHoney` | source-verified |
| Executed | `honeyGrade`: A ≤18.6% moisture & ≥90% purity & not crystallized; B ≤20% & ≥80%; C ≤22%; else processing; residue → processing; smoke: ≥25% → processing, >8% drops A→C or B→C, >0 drops A→B | `engine/apiary-quality.ts#honeyGrade` | source-verified |
| Executed | `honeyGradeFromHiveState` derives the grade from persisted moisture/purity/residue/smoke/health (not caller labels) | `apiary-quality.ts#honeyGradeFromHiveState` | source-verified |
| Executed | Multipliers 1.0 / 0.9 / 0.72 / 0.4 in `honeyGrade` and `market-sale-paths.ts#gradeMultiplier`; grade carried on the harvested lot and re-derived at sale from persisted hive state (worst of lot grade and state grade) | `market-sale-paths.ts#gradeMultiplier`, `honeyStateGrade` | source-verified |
| Effective | Harvest lot value uses `baseValueCents × worst grade multiplier × storage quality multiplier`; `honeyOversupplyDiscountForSale`/`withHoneyOversupplyOnLot` applies the 25% bumper discount | `harvestApiaryHoney`, `engine/bees.ts#resolveHoneyOversupply` | source-verified |
| Effective | Smoke taint is accrued in the tick only when smoke index ≥ `SMOKE_TAINT_ONSET_INDEX` (55), persisted as `smokeTaintPct`, and graded down (not merely warned) | `bees-winter-storage.ts`, `apiary-quality.ts#smokeHoneyTaintRisk` | source-verified |
| Observable | `apiaryAlerts` raises smoke-taint, withdrawal and storage alerts; `get_apiary_quality` publishes grade, moisture, purity, stored grade, storage loss | `engine/bees.ts#apiaryAlerts` | source-verified |
| Settled | Harvest posts inventory/livestock_sales and labour/cash; `sell_product` settles from catalog base price and state grade | `harvestApiaryHoney`, `sellLivestockProduct` | source-verified |
| Caller override | `ignoredCallerArgs` includes moistureHist/purity/smoke/temp/humidity/days/crystallized/crewSize/hourlyWageCents; price args are rejected outright | `harvestApiaryHoney`, `PRODUCT_PRICE_ARGS` | source-verified |

## Trace

Hive state (moisture/purity/health/smoke/residue) → `honeyGrade` (per colony) → worst grade of the apiary → lot created with grade; sale recomputes `honeyStateGrade(state)` and takes the worst of lot and hive → `settledLotPriceCents` applies the multiplier. Declared lot grade can only lower, never upgrade.

## Findings

- No defects found for this stage. Grade, multiplier and smoke-taint consequences are live and persisted; caller labels cannot override.
- Note: `honey_extracted` catalog base price is 500¢/lb with medium confidence; NAV carries the graded inventory value.

# Stage 4 — Honey taint (smoke and bees)

**Intent.** Does smoke affect `honeyGrade` or honey lots, or is taint absent from apiary quality?

**Source-verified chain.** `apiary-quality.ts#smokeHoneyTaintRisk:73` (onset 55) accumulates percent taint per smoky day; `bees-winter-storage.ts#settleApiaryWinterAndStorage:90-106` reduces prior taint by mitigation, adds risk when `smokeIndex >= smokeTaintOnsetIndex (55)` and debits colony health by `(index-55)*0.01`. `honeyGrade:123` downgrades tainted honey: any taint A→B, >8 % A→C, ≥25 % → processing (`:155-158`). Bees persists `smokeTaintPct` (`bees.ts:1325`) and harvest folds it into lot grade and `priceMultiplier` (`registry-apiary-harvest.ts:216-253`). `manage_bees action:clean_storage` applies a 25 % one-shot mitigation (`bees.ts:94`, `registry-livestock-bees-actions.ts:1415-1445`), cleared after one tick (`bees.ts:1326-1328`).

**Runtime probe:** `smokeHoneyTaintRisk(80,3)=6.7 %`; `honeyGrade` clean → A, taint 10 % → C, taint 30 % → processing.

**Finding (Medium).** `observe.ts:533-546` grades honey from `view.smokeTaintPct` via an unsafe cast that also uses stale moisture/purity names; the food-safety view can show 0 taint while settlement grades the lot C/processing. **Fix:** read `entry.smokeTaintPct` and `honey*` fields directly.

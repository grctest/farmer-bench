# Stage 6 — Sale and grade

**Question:** do graded honey lots settle to cash via `buyerChannelGate`, and does storage quality change realized price?

**Answer:** the first half works — graded lots settle real cash and the buyer gate is live. The second half fails: realized price reflects a **caller-supplied** grade and buyer standing, not storage conditions.

## What works

- `sell_product product=honey_extracted` reaches `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`, product handling at `:176,212,228,466-512`). It resolves inventory lots (`:217-223`), checks quantity (`:255-265`), computes revenue and posts a balanced `cash`/`inventory`/`livestock_sales` ledger entry ( `:551-557,612-669`), and updates `finance.cashCents` (`:673-685`). Caller price arguments are rejected by `PRODUCT_PRICE_ARGS` (`:100-110`) — price is state/catalog-owned. [[lat.md/events-markets#Markets and risks#Markets and prices]]
- Grade reaches cash. `honeyQualityMultiplier` (`:112-125`) takes the worst `honeyGrade` across apiary entries; `lotQualityMultiplier` (`:231-245`) takes the worst `grade` on the lots; `productQualityMultiplier` (`:246-254`) combines them and multiplies `baseRevenueCents` (`:551-557`). `GRADE_MULTIPLIERS` (`src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS:200-214`) matches `honeyGrade`'s multipliers exactly (A 1, B 0.9, C 0.72, processing 0.4), and the result is reported as `honeyGradeMultiplier` (`:696-698`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- `buyerChannelGate` is live at sale (`registry-livestock-sales.ts:466-512`). It derives the worst apiary `buyerStanding?.band` (`:467-479`), maps it to a channel capacity (preferred 2000 lb / reliable 500 / watch 100), and calls `buyerChannelGate` (`apiary-quality.ts#buyerChannelGate:527-556`). A `suspended` band returns `BUYER_SUSPENDED` and blocks the sale entirely (`:487-498`); a quantity above cap returns `BUYER_CHANNEL_CAP` with the saleable amount (`:499-511`). The gate's 1.06 preferred-band price multiplier feeds `baseRevenueCents` through `honeyGate.priceMultiplier` (`:555`).
- Standing is genuinely state-derived during normal play: `derivedApiaryBuyerStanding` (`src/farmbench/engine/bees.ts#derivedApiaryBuyerStanding:140-171`) counts settled/missed contracts and residue violations and is recomputed by the apiary night tick (`:1024-1031`). [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]

## What is broken or missing for an AI agent

- **Storage quality never touches realized price.** The only grade inputs at sale are `entry.honeyGrade` (written at harvest from caller args) and `lot.grade` (also written at harvest). `dryStorageSuitability`'s `gradeAfterDays` has no path to either (Stage 3). A honey lot stored in a hot, humid shed sells for exactly what an identical lot stored cool and dry sells for, provided both were harvested with the same caller arguments.
- **Grade is trivially self-selected.** `harvestApiaryHoney` defaults `moisturePct:17.5` and `floralPurityPct:92` (`registry-apiary-harvest.ts:157-158`), which satisfy grade A (moisture ≤18.6, purity ≥90) with `crystallized` false. `manageBeesGrade` uses the same defaults (`registry-livestock-bees-actions.ts:1122-1123`). The agent never has to earn grade A through drying or storage; it is the null action. [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **F-08 (medium): standing is caller-overridable.** `manageBeesStanding` (`registry-livestock-bees-actions.ts#manageBeesStanding:1336-1385`) accepts `deliveredContracts`, `missedContracts`, `residueViolations`, `yearsTrading` overrides and, when any are present, writes the resulting band/score to **every** apiary entry (`:1364-1381`). There is no cap, provenance check, or catalog guard. An agent can self-declare `preferred` standing to raise the channel cap from 500 to 2000 lb and add the 6 % premium, or erase a residue-driven `suspended` band that should block the sale. The data marks `source: 'caller override'` (`:1375-1377`) but nothing consumes that marker to discount the result.
- The sale-side residue test is a no-op for honey (Stage 5), so a lot that would be rejected for any other animal product settles in full.
- `sell_product` is livestock-only; honey works, but the redirect/alternative paths documented for crops (`[[lat.md/tool-catalog#Tool catalog#Markets and logistics]]`) do not apply, so there is no specialized honey buyer beyond `buyerChannelGate`'s banded cap.

## How to fix

1. After Stage 3 persists `gradeAfterDays`, make `honeyQualityMultiplier`/`lotQualityMultiplier` read the stored post-storage grade (falling back to harvest grade only if no storage record exists), so humidity/crystallization reach `productQualityMultiplier` and cash.
2. Remove the caller overrides from `manageBeesStanding` (`:1348-1369`), or make them advisory-only (`data` with no `state` mutation) and require a state-backed enabling action to change band. Never let a caller set the band that gates the sale.
3. Derive `moisturePct`/`floralPurityPct` at harvest from colony/field state and a drying process (e.g. `estimateFieldHarvestMoistureWithHumidityPct` analog for honey) rather than from caller defaults; expose the derived values read-only in `get_apiary_quality`.
4. Add a metamorphic test: two identical honey lots with different persisted storage conditions must settle at different `revenueCents`, and a caller attempting `manageBeesStanding action=standing deliveredContracts:9999` must not change the channel cap. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## Evidence

Source-verified: `registry-livestock-sales.ts:100-110,112-125,176,212,217-254,266-348,466-512,551-557,612-685,696-698`; `apiary-quality.ts#buyerChannelGate:527-556`; `market-sale-paths.ts#GRADE_MULTIPLIERS:200-214`; `bees.ts#derivedApiaryBuyerStanding:140-171,1024-1031`; `registry-apiary-harvest.ts:157-158`; `registry-livestock-bees-actions.ts:1117-1143,1336-1385`. Runtime probe unavailable (environment EIO) — see folder README.

# The honey-grade-buyer-bands farmer — agentic readiness audit (v2)

This folder re-audits FarmBench under one narrow sales lens: **honey grade and buyer standing bands set price and capacity, with a computed-but-unused premium field**. The persona manages hive health to improve grade, checks buyer standing and capacity before committing a lot, and verifies that grade/standing change cash. Pollination contracts, environmental hazards and home life are out of scope. Findings were re-derived from current source, not copied from `agent-sales-readiness/20-...`.

## Scope and method

- Grounded in root `README.md` and non-test `lat.md` topics: [[lat.md/livestock#Apiary]], [[lat.md/enterprise-economics#Apiary quality]], [[lat.md/marketing-channels#Direct channels]], [[lat.md/community-welfare#Counterparty reputation]], [[lat.md/tool-domains#Bee and apiary actions]], [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/agent-readiness]], [[lat.md/simulation]]. No `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**` or `deferred/**` file was read.
- Traced every section-4 symbol with verified line numbers: `honeyGrade` (`apiary-quality.ts:123`), `honeyGradeFromHiveState` (`:596`), `buyerStanding` (`:457`), `BuyerStanding.premiumPct` (`:414,495`), `buyerChannelGate` (`:813`), `buyerStandingPriceMultiplier` (`:443`), the local `honeyQualityMultiplier` (`registry-livestock-sales.ts:149`), `sellLivestockProduct` (`:190`) and the hive-health grade/sale callers. No live model provider was invoked.
- Probe limitation: `bun` is not installed here (`bun run ...` → exit 127), and the mount intermittently returns `Input/output error`. No fixed-seed run was executed and no result fabricated; evidence is source + committed artifact. Recorded as F-08.

## Verdict

**Partially ready.** The v1 Critical gap is fixed: `BuyerStanding.premiumPct` now flows into a live price path (`buyerChannelGate` → `buyerStandingPriceMultiplier` → `baseRevenueCents`), caller-forgeable standing/grade are gone, and honey grade is derived from persisted hive health. **The most important remaining gap is that standing capacity binds by whole-lot rejection rather than partial filling and is a handler literal invisible to observation** — `channelCapacityLb = 2000/500/100` at `registry-livestock-sales.ts:635-646`, with `saleableLb < quantity` returning an error at `:660-668`. A second live defect double-applies the honey grade multiplier at sale (`:320` plus `:327`).

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Grade and standing band are observable; capacity bands and sale terms are not. |
| 2. Honey grade | [stage-2-honey-grade.md](stage-2-honey-grade.md) | Grade is state-derived and reaches lot value and sale cash. |
| 3. Standing and gate | [stage-3-standing-and-gate.md](stage-3-standing-and-gate.md) | `buyerChannelGate` is a real dispatcher gate; caller overrides cannot forge a band. |
| 4. Premium field | [stage-4-premium-field.md](stage-4-premium-field.md) | `premiumPct` is read by the live gate; `inspectionFrequency` remains unread. |
| 5. Quality multiplier | [stage-5-quality-multiplier.md](stage-5-quality-multiplier.md) | `honeyQualityMultiplier` is live but compounded with the lot grade multiplier. |
| 6. Capacity | [stage-6-capacity.md](stage-6-capacity.md) | Band limits quantity by rejecting the whole sale, not by partial fill. |
| 7. Public sale | [stage-7-public-sale.md](stage-7-public-sale.md) | `sell_product honey_extracted` uses the engine quote and rejects caller prices. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/reputation posts are real; no honey-sale artifact; seed 1 unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with verified file/symbol fixes and fix order. |

## Cross-cutting facts

- `honeyGrade` (`apiary-quality.ts:123-140`) is called from four production paths: `dryStorageSuitability` (`:242`), `apiaryStorageQuality` (`:319`), `honeyGradeFromHiveState` (`:608`) and `tools/registry/foundation.ts:543`; hive state is also published in `bees.ts:1163`, `observe-views.ts:675` and scored at `scoring.ts:345`. [[lat.md/enterprise-economics#Apiary quality]]
- `honeyGradeFromHiveState` (`apiary-quality.ts:596-612`) derives grade from persisted moisture/purity/residue/smoke/health; the sale handler's local `honeyQualityMultiplier` (`registry-livestock-sales.ts:149-167`) uses it and only accepts a caller-declared grade when it is *worse* (`:158-163`). [[lat.md/livestock#Apiary]]
- `buyerStanding` (`apiary-quality.ts:457-505`) computes `score`, `band`, `premiumPct` from `BUYER_BAND_PREMIUM_PCT` (`:423-429,495`) and `inspectionFrequency` (`:500`). Production callers: `registry-apiary-harvest.ts:252` and `tools/registry/foundation.ts:552`. [[lat.md/community-welfare#Counterparty reputation]]
- `buyerChannelGate` (`apiary-quality.ts:813-840`) is called live at `registry-livestock-sales.ts:634`; it returns `priceMultiplier: buyerStandingPriceMultiplier(input.band, input.premiumPct)` (`:837`), which the sale applies at `:707` (`:632` supplies the band-derived premium). Suspended standing blocks with `BUYER_SUSPENDED` (`:817-824`).
- Capacity is a handler literal: `preferred → 2000 lb`, `reliable → 500 lb`, others → 100 lb (`registry-livestock-sales.ts:635-640`); the authoritative band is the worse of state-derived and persisted bands (`:616-629`), so caller forging cannot raise it.
- Honey lots are minted by `harvestApiaryHoney` (`tools/livestock/registry-apiary-harvest.ts:28`, routed from `manage_bees action=harvest` at `registry-livestock-bees.ts:87`) with `grade: lotGrade` at `:325`, where `lotGrade` is the worst of hive/storage grades (`:216-232`). This doubles with the hive multiplier at sale (F-05).
- `manageBeesGrade` (`registry-livestock-bees-actions.ts:1166-1205`) is read-only and state-derived; caller grade args are reported in `rejectedCallerGradeArgs`. `manageBeesExtraction` (`:1207-1275`) draws down `honeyKg` and books labour but mints no saleable lot (F-06). [[lat.md/tool-domains#Bee and apiary actions]]
- `sellLivestockProduct` rejects `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:133-142,215-227`) and quality/standing caller args (`:199-213`); posts `cash`/`receivables` + `inventory`/`livestock_sales` (`:827-867`) and calls `recordSaleReputation(..., 'processor', ...)` at `:877`. [[lat.md/events-markets#Markets and prices]]
- Observation: `get_apiary_quality` publishes `honeyGrade` (grade/moisture/`priceMultiplier`) and `honeyBuyerPremiumPct` (`observe-views.ts:675-687`), and `ApiaryObservation.buyerStanding` publishes the band (`:1461`); the 2000/500/100 lb capacity is not published. [[lat.md/tool-catalog#Observation and memory]]
- `inspectionFrequency` (`apiary-quality.ts:415,500`) has no production reader; the only other occurrence is an optional field in `specialty-contracts.ts:89`.
- Committed artifact `docs/reference/scripted-year-baseline.json`: seed 1 −470,673¢ (unprofitable), seeds 2/3 +883,993¢/+1,511,275¢; no honey-sale mechanic scenario; prose in `README.md:3` / `lat.md/validity-evidence.md:11` quotes different figures. [[lat.md/validity-evidence#Baselines]]

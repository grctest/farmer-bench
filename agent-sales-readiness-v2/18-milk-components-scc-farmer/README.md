# The milk-components-scc farmer — agentic readiness audit (v2)

This folder re-audits FarmBench under one narrow sales lens: **components, SCC tiers and cold-chain breaks decide saleable milk value**. The persona manages herd health to lower SCC, tracks butterfat/protein, protects the cold chain, and reconciles the milk check against grade and spoilage. Crop farming, honey and home life are out of scope. All findings were re-derived from current source, not copied from `agent-sales-readiness/18-...`.

## Scope and method

- Grounded in root `README.md` and non-test `lat.md` topics: [[lat.md/livestock#Dairy and processing]], [[lat.md/livestock-systems#Nutrition and growth]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/environmental-systems#Environmental readiness integration]], [[lat.md/community-welfare#Counterparty reputation]], [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation]]. No `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**` or `deferred/**` file was read.
- Traced every section-4 symbol with verified line numbers: `milkComponentPricing` (`dairy-operations.ts:558`), `milkSettlementMultiplier` (`:487`), `milkGrade` (`:305`), `milkSpoilageShare` (`:270`), `milkAndBlock` (`:334`), `milkAndBlock` in `livestock-cohorts.ts:981`, `sccPriceAdjustmentCentsPerCwt` (`calibrated-livestock.ts:191`), `sellLivestockProduct` (`registry-livestock-sales.ts:190`) and the `milkSettlementValueCents` call at `:715`. No live model provider was invoked.
- Probe limitation: `bun` is not installed here (`bun run ...` → exit 127), and the mount intermittently returns `Input/output error`. No fixed-seed run was executed and no result fabricated; evidence is source + committed artifact. Recorded as F-08.

## Verdict

**Partially ready.** The suspected dead seams are mostly closed: `sccPriceAdjustmentCentsPerCwt` is wired through `milkSettlementMultiplier` (`:513`) into `milkComponentPricing` (`:575`) and into cash via `milkSettlementValueCents` (`registry-livestock-sales.ts:715`); `milkSpoilageShare` now reduces settled cash at `:749-753`; caller temperature/price/quality marks are ignored (`:132-142,199-213`). **The single most important gap is that `milkGrade` is a label only — it is computed at `:697` but the paid multiplier is the same component/SCC number, so an agent earns no independent premium or discount for grade; the SCC rejection tier is also pre-empted by the 400k dump gate.**

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | No pre-sale component/SCC/grade/cold-chain projection; only a binary warm-tank observation. |
| 2. Component pricing | [stage-2-component-pricing.md](stage-2-component-pricing.md) | Butterfat/protein adjustments reach the net multiplier and cash. |
| 3. SCC adjustment | [stage-3-scc-adjustment.md](stage-3-scc-adjustment.md) | `sccPriceAdjustmentCentsPerCwt` is live; premium/penalty tiers partially reachable, rejection not. |
| 4. Milk grade | [stage-4-milk-grade.md](stage-4-milk-grade.md) | `milkGrade` is a label over the same multiplier; no independent price or acceptance effect. |
| 5. Spoilage | [stage-5-spoilage.md](stage-5-spoilage.md) | `milkSpoilageShare` reduces cash; warm tank is derived from persisted herd state. |
| 6. Product sale | [stage-6-product-sale.md](stage-6-product-sale.md) | `sell_product`/market channels reach `sellLivestockProduct`; caller prices rejected. |
| 7. Milk and block | [stage-7-milk-and-block.md](stage-7-milk-and-block.md) | `milkAndBlock` gates production and sale; the sale-time temperature check is deliberately clamped. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/receivables/reputation posts are real; no committed milk-sale artifact. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with verified file/symbol fixes and fix order. |

## Cross-cutting facts

- `milkSettlementMultiplier` (`dairy-operations.ts:487-525`) is the single price authority: component multiplier from `proteinPriceAdjustmentCentsPerCwt` + `butterfatPriceAdjustmentCentsPerCwt` (`:505-516`), SCC adjustment at `:513` via `sccPriceAdjustmentCentsPerCwt` (`calibrated-livestock.ts:191-222`), clamped and combined at `:518-524`. [[lat.md/livestock#Dairy and processing]]
- `milkComponentPricing` (`dairy-operations.ts:558-580`) delegates to the multiplier at `:575`; production callers are `registry-livestock-sales.ts:691` and `registry-livestock.ts:789`; `milkGrade` (`dairy-operations.ts:305-327`) itself calls `milkComponentPricing` at `:310`.
- `sellLivestockProduct` (`registry-livestock-sales.ts:190`) rejects price-like args via `PRODUCT_PRICE_ARGS` (`:133-142`, `:215-227`) and quality/standing args via `ignoredCallerArgs` (`:199-213`); the milk quote is applied at `:715-719` and spoilage at `:749-753`.
- `milkAndBlock` (`dairy-operations.ts:334`) has three production callers: `registry-livestock.ts:731` (collect), `livestock-cohorts.ts:981` (detail tick), `registry-livestock-sales.ts:521` (sale gate, temperature clamped to `TANK_TEMP_SAFE_MAX_C` at `:531`).
- `milkSpoilageShare` (`dairy-operations.ts:270-285`) returns zero unless tank > 4 °C (`TANK_TEMP_SAFE_MAX_C:86`) and hours uncollected > 0; full dump at ≥9 °C (`TANK_TEMP_FULL_DUMP_C:88`, `tankDumpShare:190-200`).
- `sccPriceAdjustmentCentsPerCwt` tiers (`calibrated-livestock.ts:119-135`): premium ≤100k (+40¢/cwt), penalty 350–500k (−75¢/cwt), rejection ≥750k. The sale gate dumps at herd SCC > 400k (`registry-livestock-sales.ts:521,539-547`), so the 400–500k penalty sub-band and the 750k rejection tier cannot reach cash. [[lat.md/livestock#Dairy and processing]]
- `lactationCurveFraction` (`dairy-operations.ts:42`) has **no** production caller; `milkSccDiscountFactor` (`:441`) is called only by `livestock-depth.ts:320`. [[lat.md/agent-readiness]]
- Settlement posts `cash` or `receivables` and consumes the inventory lot (`registry-livestock-sales.ts:827-877`), then calls `recordSaleReputation(...'processor', revenueCents)` at `:877`; `reputationPriceMultiplier` (`reputation.ts:61`) feeds price one-way via `settledLotPriceCents` (`market-sale-paths.ts:123-135`).
- Observation has no component/SCC/grade slice: `observe-views.ts:1428` publishes only a binary warm-tank/cooler count; `StorageObservation` (`observe.ts:330-355`) is grain-only. [[lat.md/tool-catalog#Observation and memory]]
- Four phases × 365 = 1460 ticks (`clock.ts:20`, `calendar.ts:30`); canonical tick order `tick.ts:26`, `systems.ts:157`. [[lat.md/simulation#Phase clock]]
- Committed artifact `docs/reference/scripted-year-baseline.json`: seed 1 −470,673¢ (unprofitable), seeds 2/3 +883,993¢/+1,511,275¢, one harvested crop lot, no milk-sale scenario; prose in `README.md:3`/`lat.md/validity-evidence.md:11` quotes different figures. [[lat.md/validity-evidence#Baselines]]

# Flower grade-premium farmer — agentic readiness audit (v2)

Audit of one narrow lens: `florist_a/b/c/cull` haircuts come from the lot, interact with buyer standing, and cannot be regraded by a caller at sale time. Home life and unrelated tech trees are out of scope.

## Scope and method

- Grounded in `lat.md/enterprise-economics#Chains and sale paths`, `lat.md/crops#Crops and soil#Crop quality and rotation memory`, `lat.md/marketing-channels#Direct channels`, `lat.md/community-welfare#Counterparty reputation`, `lat.md/catalog-domains#Products, markets, and finance`, `lat.md/flowers#Quality, storage, and postharvest`, `lat.md/simulation#Phase clock`, `lat.md/validity#Exploits, metamorphic, and counterfactual`, and root `README.md`.
- Caller chains source-verified over 601 TS files. The `--seed 1` CLI probe was attempted five times and blocked each time by injected `EIO` in CLI command modules; no ledger delta observed. One **runtime-probed pure-helper** execution succeeded: `GRADE_DISCOUNTS === CANONICAL_GRADE_DISCOUNTS`, florist rates `0 / 0.08 / 0.22 / 0.65`, default `0.05` (no dispatcher, no ledger effect).

## Verdict

**Lens works; the prompt's suspected defect is already fixed.** The canonical haircut table does contain all four florist grades, so no flower lot falls to the 5% default, and `settledLotPriceCents` reads grade from lot state with a hard cap that cannot lift a zero quote. Remaining gaps are citation drift (`gradeMultiplier` and `buyerStandingPriceMultiplier` are not the live flower-price path), a stale comment, and proxy-only season evidence.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lot grade, haircuts and standing are observable before sale. |
| 2. Grade truth from lot | [stage-2-grade-truth.md](stage-2-grade-truth.md) | Grade stamped at harvest; sale reads state, not a caller argument. |
| 3. Published haircut table | [stage-3-haircut-table.md](stage-3-haircut-table.md) | Four florist keys present (runtime-probed); default fallthrough does not occur. |
| 4. Standing interaction | [stage-4-standing-interaction.md](stage-4-standing-interaction.md) | Standing scales direct price; `buyerStandingPriceMultiplier` is apiary-only. |
| 5. No regrading by caller | [stage-5-no-regrading.md](stage-5-no-regrading.md) | Caller grade/price keys reported ignored; engine grade used. |
| 6. Lot value cap | [stage-6-lot-value-cap.md](stage-6-lot-value-cap.md) | Booked value capped at graded quote; zero quote stays zero. |
| 7. Tool and catalog wiring | [stage-7-tool-and-catalog-wiring.md](stage-7-tool-and-catalog-wiring.md) | Table loaded into tools; alias helpers drift from cited path. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash path real; proxy-only lens. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with exact fixes. |

## Cross-cutting facts

- `GRADE_DISCOUNTS` (`engine/grade-discounts.ts:21-65`) includes `florist_a:0`, `florist_b:0.08`, `florist_c:0.22`, `cull:0.65`; `DEFAULT_GRADE_DISCOUNT = 0.05` (`:73`) and `CANONICAL_GRADE_DISCOUNTS` is the same object (`:82-83`).
- `qualityAdjustedPriceCents` (`engine/market-sale-paths.ts:158-166`) reads `GRADE_DISCOUNTS` alias (`:128-129`) and is called by `settledLotPriceCents` (`:215`) and `marketing-contracts.ts:1142`.
- `settledLotPriceCents` (`market-sale-paths.ts:205-290`) reads `input.grade` from state at all 8 production call sites (e.g. `tools/registry/markets.ts:592-604`, `market-channels.ts:933-944`).
- `gradeMultiplier` (`:316-320`) callers are livestock/apiary (`tools/livestock/registry-livestock-sales.ts:204-528`, `registry-apiary-harvest.ts:247-267`), not flower sales.
- `buyerStandingPriceMultiplier` (`engine/apiary-quality.ts:443`) callers are `:891` (honey sale) and `engine/observe-views.ts:858` (readout); direct florist standing goes through `directSalePriceCents` (`engine/direct-channels.ts:101-112`; caller `market-channels.ts:928`).
- Registered lens: `proxyLens(marketLens('63-flower-grade-premium-farmer', 'florist grade premium (priced proxy)', 610, 300))` at `runner/lifecycle-drivers-environmental.ts:1497-1504`.

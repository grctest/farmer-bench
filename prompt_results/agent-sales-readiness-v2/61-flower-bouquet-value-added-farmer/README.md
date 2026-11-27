# Bouquet / wreath value-added farmer — agentic readiness audit (v2)

Audit of one narrow lens: a finishing line turns graded cut stems into bouquets/wreaths with a dated shelf life, a published price, preserved grade, and spoilage rejection. Scope is the public tool surface and a fixed-seed 365-day season; home life and unrelated tech trees are out of scope.

## Scope and method

- Grounded in the non-test topic docs `lat.md/flowers#Markets and settlement`, `lat.md/flowers#Quality, storage, and postharvest`, `lat.md/marketing-channels#Marketing channels#Direct channels`, `lat.md/compliance-trade#Compliance and trade integrity#Food safety`, `lat.md/catalog-domains#Catalog domains#Products, markets, and finance`, `lat.md/enterprise-economics#Enterprise economics#Chains and sale paths`, `lat.md/simulation#Phase clock`, `lat.md/validity#Exploits, metamorphic, and counterfactual`, and root `README.md`.
- Every cited symbol was searched across all of `src/farmbench/**/*.ts` (601 TS files read with retry). Caller chains below are **source-verified**. The literal `--seed 1` CLI probe was attempted five times and blocked on each attempt by injected `EIO` faults in CLI command modules; no cash/NAV delta was observed and none is claimed.
- One **runtime-probed** pure-helper check succeeded: `GRADE_DISCOUNTS === CANONICAL_GRADE_DISCOUNTS`, florist rates `0 / 0.08 / 0.22 / 0.65`, default `0.05`. This was a direct module execution, not a dispatcher probe, and moves no ledger.

## Verdict

**Mechanically ready, evidence-proxy only.** The prompt's suspected dead seam is largely already closed: bouquet/wreath/dried-flower lines exist, the price helper has four production callers, flower grade is inherited, spoilage and withdrawal are enforced before cash, and caller prices are reported as ignored. Remaining gaps are a private/not-registered sale helper, provisional uncalibrated prices, a sale-time expiry gate that reads a nightly `spoiled` flag rather than the lot date, and proxy-only season evidence.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Observation exposes lines, finished lots, prices and grade; no named `sellFinishedGoodLot` tool. |
| 2. Finishing lines | [stage-2-finishing-lines.md](stage-2-finishing-lines.md) | `bouquet`/`wreath`/`dried_flowers` lines are live; prices are provisional code literals. |
| 3. Grade preservation | [stage-3-grade-preservation.md](stage-3-grade-preservation.md) | Finished lot inherits source florist grade; discounts are live but uncalibrated. |
| 4. Published price | [stage-4-published-price.md](stage-4-published-price.md) | `finishedGoodPriceCentsPerKg` has four production callers and authors the quote. |
| 5. Shelf life and spoilage | [stage-5-shelf-life-spoilage.md](stage-5-shelf-life-spoilage.md) | Nightly write-down plus `EXPIRED_PRODUCT` block; sale gate reads a persisted flag. |
| 6. Sale tool | [stage-6-sale-tool.md](stage-6-sale-tool.md) | Private helper reached through `sell_product`; gate enforced in three paths. |
| 7. Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | Caller price keys collected into `ignoredArgs`; engine price settles. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash posting in code; reference lane is an explicitly priced proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-06 with exact symbol fixes. |

## Cross-cutting facts

- `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:44-185`) includes `bouquet` (10-day shelf life, 4,200c/kg), `wreath` (14-day, 3,600c/kg) and `dried_flowers` (365-day, 5,800c/kg); the prompt's "no bouquet/wreath line" suspicion is **false**.
- `finishedGoodPriceCentsPerKg` (`:195-203`) live callers: `tools/registry/markets.ts:125,669`, `tools/registry/market-channels.ts:384`, `tools/registry/value-added-processing.ts:109`.
- `sellFinishedGoodLot` is a private helper at `tools/registry/markets.ts:111-211` with one caller (`:675`); it is **not** a registered tool. The registered tool is `sell_product` (`:654`).
- No `processed_*` record exists anywhere in `src/farmbench/catalog`; all finished-good prices are provisional code literals (`:37-43`).
- `grade-discounts.ts:21-65` contains `florist_a:0`, `florist_b:0.08`, `florist_c:0.22`, `cull:0.65`; canonical alias is the same object (`:82-83`).
- Spoilage share `0.6` (`:283`) is read by `value-added-processing.ts:847,878` and `postharvest.ts:600,631`; nightly driver `labor-system.ts:691`.
- `runner/lifecycle-drivers-environmental.ts:1481-1488` registers `61-flower-bouquet-value-added-farmer` via `proxyLens` — "bouquet value-added quote (priced proxy)".

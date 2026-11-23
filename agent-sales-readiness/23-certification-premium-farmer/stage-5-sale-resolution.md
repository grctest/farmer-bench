# Stage 5 — Sale resolution

The pivotal question: does an active certificate actually raise the cash received through the public sale tool, and can the agent spoof its own price? The answer is yes on both counts in the right direction. `sell_spot` rejects caller `priceCents`, derives an engine quote, multiplies it by the resolver's premium, and `sellSpotLot` posts the premium-inclusive revenue to cash and the ledger.

## What works

- `sell_spot` is registered once (`src/farmbench/tools/registry/markets.ts:160-166`, phase `E`) and rejects a caller-supplied `priceCents` with `INVALID_SALE` and reason `spot price is engine-controlled` (`:185-194`). `sell_direct` similarly ignores caller prices (description at `src/farmbench/tools/registry/market-channels.ts:212-213`; the crop path recomputes from `basePrice` at `:495-538`). [[lat.md/events-markets#Markets and prices]]
- The base quote is `counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` with a catalog `base_price` fallback (`src/farmbench/tools/registry/markets.ts:201-210`), and the lot's grade/quality is folded in by `settledLotPriceCents` (`:440-473`); the comment at `:437-439` explicitly says no caller mark enters this price.
- The premium is applied at `src/farmbench/tools/registry/markets.ts:474-480`: `effectivePrice = max(1, round(settledPricing.priceCentsPerUnit × (1 + certificationPremiumPct / 100)))`. It reaches `sellSpot`/`sellSpotLot` at `:518-538`.
- `sellSpotLot` (`src/farmbench/engine/markets.ts:376-502`) computes `grossRevenueCents = paidQuantity × priceCentsPerUnit` (`:419`), debits `cash` / credits `crop_sales` in the ledger (`:445-484`), and sets `finance.cashCents` (`:427-431,485-493`). `recordSaleReputation` (`src/farmbench/tools/registry/markets.ts:539-543`) then moves buyer reputation with revenue. NAV folds cash directly (`src/farmbench/engine/scoring.ts:357-381`). [[lat.md/community-welfare#Counterparty reputation]]
- `sell_direct` applies the same resolver premium (`src/farmbench/tools/registry/market-channels.ts:509-538`) and posts cash via `sellSpotLot` (`:549-560`), plus a channel premium and labour charge (`:389-448,561-587`).
- The result data echoes `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `certificationPremiumPct` and `certificationFraudCaught` (`src/farmbench/tools/registry/markets.ts:654-666`), so an agent can observe the uplift after the sale. [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- **Advertised schema contradicts the handler.** `src/farmbench/tools/input-schema-fallbacks.json` (`tools.sell_spot`) includes `priceCents` in the generated property set, yet the handler rejects `priceCents` (`:185-194`). A provider-driven agent that trusts the schema can burn rounds on a rejected call. [[lat.md/tool-domains#Schema fallbacks]]
- **No pre-sale quote tool carries the certification premium.** There is no `get_quote` that returns `effectivePriceCentsPerUnit`; the agent only sees `certificationPremiumPct` and `effectivePriceCentsPerUnit` in the *post-sale* result (`:654-666`). `get_certifications` shows the nominal `premiumPct` but not whether records are complete enough to keep it at settlement.
- **Mycotoxin/grade can mask the premium in the headline price comparison.** `effectiveGrade` becomes `sample` when `mycotoxinRisk >= 50` (`src/farmbench/tools/registry/markets.ts:428-473`), so a premium sale and a non-premium sale of different lots are not directly comparable without reading the full result payload. This is not a defect in the premium itself, but it weakens observability.
- Work-order binding is irrelevant to this tool: `sell_spot` is a direct mutation tool, not a work order; `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1452-1483`) binds machine/operator for crop *work* only. An agent should not expect an `activate_work_order` step for a sale. [[lat.md/tool-domains#Work-order tools]]

## How to fix

- Remove `priceCents`/`priceCentsPerUnit` from the generated `sell_spot` fallback schema (or add a `priceCentsRejected` note in its description) so provider-facing input matches the handler.
- Add a read-only `quote_certified_sale` tool that calls `resolveCertificationSale` in preview mode and returns `basePrice`, `premiumPct`, `recordsComplete`, `fraudRisk` and the projected effective price, with `enablingTool:'sell_spot'`.
- Echo `grade`, `effectiveGrade` and `certificationPremiumPct` in the observation's sale-readiness slice so a before/after comparison is possible without a dry run.

## Evidence

Source-verified: `src/farmbench/tools/registry/markets.ts:160-210,315-326,428-480,518-560,654-703`; `src/farmbench/engine/markets.ts:376-502`; `src/farmbench/tools/registry/market-channels.ts:212-213,389-448,495-560`; `src/farmbench/engine/scoring.ts:357-381`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.sell_spot`); `src/farmbench/tools/registry-work-orders.ts:1452-1483`. Runtime seeded probe unavailable (canonical JSON `TypeError`, see folder README); no live cash delta was observed.

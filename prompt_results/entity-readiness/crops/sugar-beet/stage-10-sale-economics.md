# Stage 10 — Sale economics by quality grade

**Verdict: Partially functional** — spot settlement applies the value factor downward and the 0.8 fallback; the forward/coop delivery outlet bypasses the graded/value pricing and can pay more than spot for a low-grade lot (F-03).

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `sell_spot` (root weight lots allowed), `sign_marketing_contract` (coop channel), `get_market_prices`; the cooperative channel lists `sugar_beet`; the `coop_contract` channel pays the catalog cooperative basis | `catalog/data/markets/markets.json:26-55`, `tools/registry/markets-tool-sell-spot.ts:123`, `tools/registry/markets.ts:862` | source-verified |
| Reachable | `sell_spot` accepts a `t` lot; `sign_marketing_contract(crop='sugar_beet', buyer='coop_contract')` creates an open contract satisfying `hasOpenContractForCrop`; no caller price is accepted (`CALLER_PRICING_IGNORED`) | `tools/registry/markets-tool-sell-spot.ts:285-300,632-660`, `tools/registry/markets.ts:1008-1035` | source-verified |
| Executed | Spot: `settledLotPriceCents` reads lot `valueCents`, `lotQualityPricingInputs` (incl. `storageQuality`) and the market quote; `rootStorageSettlementDock` caps payable when clamp loss/condition is present; `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR=0.8` book the fallback at harvest | `engine/market-sale-paths.ts:645-890`, `engine/market-sale-paths.ts:376-404`, `engine/crop-completion-harvest.ts:1038-1051` | source-verified |
| Effective — **F-02** | `settledLotPriceCents` only raises above the grade quote when `stateDerivedValueFactor && settledValueFactor`; the lot never carries `settledValueFactor`, so a high-sugar value factor is capped at `gradeAdjustedMarketPriceCents`. Low-sugar is docked (min) as intended | `engine/market-sale-paths.ts:868-886`, `tools/registry/markets-tool-sell-spot.ts:645-651`, `engine/harvest.ts:928-980` | source-verified |
| Effective — **F-03** | `settleDueForwardContracts` prices delivery with `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` and calls `sellSpotLot(..., priceIsStateDerived=true)`; it does not call `settledLotPriceCents`, `sugarBeetValueFactorForMeasuredQuality` or `rootStorageSettlementDock`. A US No.2 sugar beet with 14% sugar gets only the 2% grade haircut on the contract (≈4,704¢/t vs ≈4,300–4,400 on spot), and a rotted/frozen clamp is not docked at contract delivery | `engine/marketing-contracts.ts:1352-1445`, `engine/market-sale-paths.ts:438-445` | source-verified |
| Effective | Grade distinctions: `GRADE_DISCOUNTS` maps US No.2 → 0.02, sample → 0.15 (shared table, shallow). Freight/haul and tare shrink: `sell_spot` on-farm has no freight; `haul_load` is bushel-only; `quantityFactor = 1 - tarePct/100` already removed tare from the lot at harvest | `engine/grade-discounts.ts#GRADE_DISCOUNTS`, `tools/registry/logistics.ts` | source-verified |
| Observable | `get_field_status` publishes `contractSettlement` (`mode`, `fallbackFactor`); `get_market_prices` publishes the quote; `sell_spot` returns `settledPricing` details | `tools/registry/observability.ts:879-897`, `tools/registry/markets-tool-sell-spot.ts:632` | source-verified |
| Settled | `sellSpotLot` posts cash and reduces inventory once; `scoreFarmRun` includes remaining inventory; `assertStateInvariants` prevents negative/unsafe lots | `engine/markets.ts#sellSpotLot:951`, `engine/scoring.ts`, `engine/state/invariants*.ts` | source-verified |

## Trace notes

- `deliver_to_coop` is bushel-only and rejects `t` lots (`lot.unit !== 'bu'`); sugar-beet cooperative delivery is via `sign_marketing_contract` + the Night `settleDueForwardContracts` path.
- `buildSettlementTicket` is not in the sugar-beet sale path (elevator only). `settledLotPriceCents` is the shared authority that matters here.
- `CONTRACT_SALE_STRICT_CROPS` excludes `sugar_beet`, so an unsigned lot remains sellable at the 0.8× fallback (not a hard gate) — consistent with the guide.

## Relevant findings

- F-02 (High): value factor >1 cannot move cash.
- F-03 (High): forward/co-op delivery bypasses the sugar/tare value factor and root storage dock.
- F-08 (Medium): `sign_forward_contract` enabling tool name is unregistered.

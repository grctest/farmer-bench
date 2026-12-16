# Stage 1 — Identity and terms (forward contract)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `sign_marketing_contract` (order 427 in `src/farmbench/tools/registry/markets.ts`), `appeal_contract_default`, `get_contract_terms` quote surface | Pass |
| Status vocabulary | `ForwardMarketingContractStatus` = `open | pending_payment | settled | defaulted` (`src/farmbench/engine/markets.ts`) | Pass |
| Terms engine-derived | Base price is the catalog crop price (`crop.base_price.amount_cents`); the offer is `forwardOfferPriceCents(spotPrice)`; `price`/`priceCents` caller args are rejected outright | Pass |
| Contract types | `forward`, `deferred_pay`, `hta`, `basis`, `min_price` only | Pass |
| Fallback factor | `CONTRACT_FALLBACK_FACTOR = 0.8` in `src/farmbench/engine/timing-curves.ts`, re-exported by `market-sale-paths.ts` | Pass |

Trace: `sign_marketing_contract` → `#signForwardContract`; `ForwardMarketingContract` persisted on `market.contracts`. No finding.

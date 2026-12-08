# Stages 1–2: Orientation and signing

## Stage 1 — Orientation

| Field | Value |
|---|---|
| Public surface | `sign_marketing_contract`, `price_hta`, `get_contract_terms`, `get_marketing_status` |
| Registration | `tools/registry/markets.ts:401`, `612` |
| Availability | phase `M/A/E` for both |
| Observation | fee bands and HTA fee surfaced in `observe-views.ts:1251`, `1400`; contract delivery/payment deadlines in `namedDeadlines` (`observe-alerts.ts:489-553`) - the original `finance.ts:255-263` reference is stale (that range is now the custom-work sale marker) |
| Evidence class | source-verified |

Forward offers and the variant menu are described by `contractFeeBandMenu` (`engine/marketing-contracts.ts:57-90`) and the observation fee-band block (`observe-views.ts:1400`). The menu lists hta_lock, hta_roll, hta_shortfall, basis_lock, minimum_price_premium and minimum_price_service.

## Stage 2 — Signing

| Field | Value |
|---|---|
| Handler | `sign_marketing_contract` (`markets.ts:407-606`) |
| Engine | `signForwardContract` (`marketing-contracts.ts:404`) |
| Mutation | appends to `market.contracts` (`681-683`) |
| Variant persistence | `storedType` stays `forward` for hta/basis/min_price and the variant is kept in `pricingVariant` (`641-648`) |
| Evidence class | source-verified |

Accepted types are `forward`, `deferred_pay`, `hta`, `basis`, `min_price` (`marketing-contracts.ts:427`). `contractPricingType` resolves `pricingVariant ?? type` (`engine/markets.ts:180-184`), so the variant survives the state-shape constraint. Caller `price`/`priceCents` are rejected outright (`markets.ts:475-486`).

`deferred_pay` requires a `paymentDay` after delivery and stores a receivable field (`marketing-contracts.ts:428-432`, `513-525`, `666-672`).

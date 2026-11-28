# Stage 2 — Signing

Design intent: `signForwardContract` must accept each variant and persist it through the dispatcher.

**Status: works; all variants persist. (source-verified)**

`signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:398`) validates `type ∈ {forward, deferred_pay, hta, basis, min_price}` (`:406-433`), enforces capacity and moisture-spec bounds (`:434-478`), resolves engine spot/offers (`:520-577`) and stores a `ForwardMarketingContract` (`:632-675`). HTA/basis/min-price keep `type:'forward'` with `pricingVariant` set (`:635-642`), while `contractPricingType` (`engine/markets.ts:142-146`) resolves the effective variant. Live caller: `sign_marketing_contract` (`tools/registry/markets.ts:454`), registered in the global tool list.

Caller prices are not authoritative: contract price comes from `offerPriceCents`/`spotPrice` (`:539-576`); caller floor is clamped to `FORWARD_TERM_BANDS.floorBandBps` (`:555-563`) and caller basis to `±basisMaxAbsCentsPerBu` (`:567-574`), both echoed in `ignoredArgs` (`:564-573,682`).

**No finding for variant persistence.**

Live chain: `sign_marketing_contract` (`markets.ts:454`) → `signForwardContract` (`marketing-contracts.ts:398`) → `market.contracts` (`:675`).

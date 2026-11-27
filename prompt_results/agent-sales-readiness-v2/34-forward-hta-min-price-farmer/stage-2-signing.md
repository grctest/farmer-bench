# Stage 2 — Signing

**Status: works; all four variants persist.**

`signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:398-694`) validates `type ∈ {forward, deferred_pay, hta, basis, min_price}` at `:406-433`, enforces capacity and moisture-spec bounds (`:434-478`), resolves the engine spot/offers (`:520-577`), and stores a `ForwardMarketingContract` at `:632-675`. HTA/basis/min-price keep `type:'forward'` with `pricingVariant` set (`:635-642`), which preserves the contract invariant while `contractPricingType` (`engine/markets.ts:142-146`) resolves the effective variant.

Live caller: `sign_marketing_contract` (`tools/registry/markets.ts:361,454`), registered through the global tool list (`tools/registry.ts:161`). A caller price is not authoritative: contract price comes from `offerPriceCents`/`spotPrice` (`:539-576`), with caller floor clamped to `FORWARD_TERM_BANDS.floorBandBps` (`:555-563`) and caller basis clamped to `±basisMaxAbsCentsPerBu` (`:567-574`), both reported in `ignoredArgs` (`:564-573,682`).

**No finding for variant persistence.** Live-caller chain: `sign_marketing_contract` (`markets.ts:454`) → `signForwardContract` (`marketing-contracts.ts:398`) → `market.contracts` (`:675`). Source-verified, not runtime-probed.

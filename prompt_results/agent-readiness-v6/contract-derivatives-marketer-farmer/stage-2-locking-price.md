# Stage 2: Locking price

Trace forward/deferred-pay/HTA/basis/min-price signing, engine offer price, bounded basis/floor, fee bands, capacity/moisture terms, delivery slot/day and duplicate IDs.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`sign_marketing_contract` (markets.ts M/A/E), `price_hta` (markets.ts M/A/E); `signForwardContract` (marketing-contracts.ts:398 → markets.ts:454).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | markets.ts#marketsToolEntries sign/price_hta | source-verified | Pass |
| Executed | signForwardContract:398; forwardOfferPriceCents:382 | source-verified | Pass |
| Effective | FORWARD_TERM_BANDS:53; CONTRACT_FEE_BANDS:37 clamps | source-verified | Pass |
| Caller-price integrity | engine mark used | source-verified | Pass |
| Settled/durable | contract IDs persisted | source-verified | Pass |
| Observable | get_market_offers / get_options | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `sign_marketing_contract` (M/A/E), `price_hta` (M/A/E)
- **Registration and availability predicate:** Requires eligible buyer/crop and capacity/moisture terms.
- **Handler / dispatcher validation & normalization:** Handler calls `signForwardContract` with engine offer price from `forwardOfferPriceCents` (markets.ts:539).
- **Engine mutation:** Basis/floor/fee clamped by `FORWARD_TERM_BANDS` and `CONTRACT_FEE_BANDS` (calibrated-finance.ts:53/37).
- **Scheduler / Night caller:** Settlement occurs at delivery through `settleDueForwardContracts` (market-system.ts:322).
- **Persisted state and invariants:** Unique contract IDs and committed quantity persisted.
- **Observation / alert / recovery:** Offers and signed contracts visible in reads.
- **Ledger / NAV settlement:** Fees and delivery settlement post once.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.

# Stage 01 — Identity and terms

**Verdict: Partial — terms state-derived, readout mispriced (FWD-01).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Instrument is `forward contract` with statuses `open\|pending_payment\|settled\|defaulted` | `engine/markets.ts#ForwardMarketingContractStatus` at `149-153`, `#ForwardMarketingContract` at `156-187` | Exact union; contract carries type/pricingVariant, price, delivery, status, settlement fields | S |
| Terms catalog-/state-derived | `tools/registry/markets.ts#sign_marketing_contract` at `454-488` | `basePriceCentsPerUnit = crop.base_price.amount_cents`; caller `price`/`priceCents` rejected at `435-445` | S |
| Exposed by `get_contract_terms` | `tools/registry/quotes.ts#getContractTerms` at `639-683` | Returns stored contracts plus spot, offer, fee bands, claim, enabling tools | S |
| Caller-supplied price/premium/deadline | `markets.ts:428-445,454-488` | Rejected (`VALIDATION_ERROR`); basis/floor only for matching variants and clamped in `signForwardContract` (CA `marketing-channels.md`) | S |

## Complete trace

- **Tool / schema**: `sign_marketing_contract` (`M/A/E`, order 37), `get_contract_terms` (`'*'`, readOnly, order 75.1), `get_contract_settlement` (75.2).
- **Registration / availability**: one entry each in `TOOL_REGISTRY`; `markets` domain; `TOOL_BY_NAME` rejects duplicates.
- **Handler**: `markets.ts:369-489` validates crop catalog row, buyer delivery slot, variant and caller price keys; delegates to `engine/marketing-contracts.ts#signForwardContract`.
- **Engine mutation**: contract appended to `state.market.contracts` by `signForwardContract` (`marketing-contracts.ts:635-733`).
- **Night caller**: `engine/market-system.ts#createMarketSystem` and `finance/financial-lifecycle.ts#advanceFinancialLifecycles` (CA `finance.md#Lifecycles`).
- **Persisted state / invariants**: `state.market.contracts`; forward/deferred status rules in `state/invariants.ts#assertStateInvariants` (CA `invariants.md#Invariant hub`).
- **Observation / alert**: `get_contract_terms`, `get_contract_settlement`, `contract_delivery:<id>` deadline with `get_contract_terms` hint (`finance.ts:219-227`).
- **Finding FWD-01**: `quotes.ts:659` sets `spot = marketPrice(state.market, 'corn')` unconditionally, so a soybean or flower contract's `spotCents`/`offerCents` are corn-derived. Fix: resolve per `contract.cropId` via `marketPriceUnit`/`marketPrice(market, contract.cropId)` with a null/explicit fallback.
- **Evidence class**: S; no runtime probe.

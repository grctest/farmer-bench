# Stage 1 - Identity and terms

Entity: `forward contract`. Evidence class: source-verified unless labelled otherwise.
Runtime: not re-probed.

## Identity

`ForwardMarketingContract` (`src/farmbench/engine/markets.ts`) is a persisted record on
`MarketState.contracts`: `id`, `type` (`forward|deferred_pay`, with `pricingVariant`
carrying `hta|basis|min_price`), `cropId`, `buyer`, `quantity`, `unit`, `priceCentsPerUnit`,
`deliveryYearIndex`, `deliveryDay`, optional `deliverySlot`, `basisCentsPerUnit`,
`capacityBu`, `maxMoisturePct`, deferred-pay `paymentYearIndex`/`paymentDay`/`receivableCents`,
`status`, delivery/shrink/drying/shortfall/settlement fields and an optional `receipt`.

Statuses: the prompt's `open|pending_payment|settled|defaulted` plus the excused
`relieved|cancelled` handled by `EXCUSED_CONTRACT_STATUSES`
(`src/farmbench/engine/info-state.ts#isExcusedContractStatus`) and validated by the hub
(`src/farmbench/engine/state/invariants.ts#assertMarket`).

## Terms authority

- Prices are engine-set: `sign_marketing_contract` rejects caller `price`/`priceCents`
  (`registry/markets.ts`), and `signForwardContract` prices from the market quote:
  forward = `forwardOfferPriceCents(spot)` (spot x 1.045, `FORWARD_PREMIUM_BPS = 450`),
  basis = spot + bounded basis, min-price = bounded floor band, HTA = spot at signing (or
  later via `price_hta`).
- Fee bands come from `calibrated-finance.ts` (`contractFeeBandMenu`) and roll/cancel fees
  are band-bounded.
- Delivery year is derived from the clock (`deliveryDay < today -> year+1`).

## Readout

`get_contract_terms` (`registry/quotes.ts`, order 75.1, phase `*`, read-only) spreads each
contract and adds `spotCents` priced **per contract crop**
(`marketPrice(market, contract.cropId)`), `offerCents`, `feeBands`, `enablingTool`
`roll_forward_contract`, plus a force-majeure `claim` derived from state. `get_contract_settlement`
(order 75.2) publishes settlement lines, including `pricingVariant`, `status`,
`receivableCents` and `enablingTool: get_contract_terms`.

A caller-supplied rate, price, premium or deadline is not accepted by the readouts or the
signing handler; the one caller term that survives is `capacityBu` (see stage 2/FWD-07).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Typed contract record and pricing variants | `markets.ts#ForwardMarketingContract`, `#contractPricingType` | source-verified |
| Statuses incl. excused states | `info-state.ts#EXCUSED_CONTRACT_STATUSES`; `invariants.ts#assertMarket` | source-verified |
| Readout is crop-correct | `registry/quotes.ts#getContractTerms` | source-verified |
| Caller prices rejected | `registry/markets.ts` `sign_marketing_contract` | source-verified |

## Verdict

Fully functional for identity and terms. FWD-01 and FWD-02 are resolved in current source.

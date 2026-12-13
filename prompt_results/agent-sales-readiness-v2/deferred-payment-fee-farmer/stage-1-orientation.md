# Stage 1 - Orientation

Question: does status expose the deferred term, the storage-fee schedule, the collection
day and the counterparty standing before the sale is accepted?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Deferred term accepted | `sign_marketing_contract type=deferred_pay` | `paymentDay` required 1..365 | `src/farmbench/tools/registry/markets.ts:430-520`, `:595-607`; `src/farmbench/engine/marketing-contracts.ts:430-446` | source-verified |
| Storage-fee schedule | `get_contract_terms.feeBands` | `contractFeeBandMenu` - **omits** `deferredPayStorage` | `src/farmbench/engine/marketing-contracts.ts:57-90`; `src/farmbench/tools/registry/quotes.ts:757-763` | source-verified |
| Fee band exists | calibration table | `deferredPayStorage: { centsPerBuPerMonth: 5 }` | `src/farmbench/engine/calibrated-finance.ts:44` | source-verified |
| Collection day | contract row / alert | `paymentYearIndex`, `paymentDay`, `contract:pending_payment` alert | `src/farmbench/engine/observe-alerts.ts:562-575`; `src/farmbench/tools/registry/quotes.ts:791-812` | source-verified |
| Counterparty standing | market channels / buyer standing | `get_market_channels`, `getBuyerStanding` | `src/farmbench/tools/registry/quotes.ts:279-360`; `src/farmbench/engine/marketing-contracts.ts:1128-1136` | source-verified |
| Pre-sign preview | none | `sign_marketing_contract` commits; no quote/dry-run for terms | `src/farmbench/tools/registry/markets.ts:430-640` | source-verified |
| Fee in settlement read | `get_contract_settlement` | lines for price, shrink, drying, shortfall, receivable - no storage fee | `src/farmbench/tools/registry/quotes.ts:780-812` | source-verified |

## What works

- The deferred-payment type is first-class: `paymentDay` is validated, persisted with a
  resolved `paymentYearIndex`, and the contract is delivered/settled through the same
  forward machinery as other types (`marketing-contracts.ts:430-446`, `:670-694`).
- Once a deferred contract is delivered and pending payment, the alert feed publishes the
  exact collection day and receivable amount with `get_contract_settlement` as the
  enabling tool (`observe-alerts.ts:562-575`).
- `get_contract_terms` lists every open contract's terms, live spot quote and fee bands,
  and buyer standing is readable through the channels/buyer-standing surfaces.

## What is broken or missing

- **The storage-fee schedule is not published in the fee menu.** `contractFeeBandMenu`
  lists HTA lock/roll/shortfall, basis and minimum-price fees but omits the
  `deferredPayStorage` band that exists in `CONTRACT_FEE_BANDS`
  (`marketing-contracts.ts:57-90` vs `calibrated-finance.ts:44`). An agent reading the
  fee menu would conclude deferred payment is free.
- **No pre-sign read of the deferred term.** There is no quote tool for a *prospective*
  contract: `paymentDay` is a caller choice, `paymentYearIndex` is derived only at signing
  (`marketing-contracts.ts:519-531`), and the collection day is visible only after
  delivery (status `pending_payment`). An agent cannot compare "deferred pay day X" with
  "forward now" before committing.
- **The collection day is derived with a hidden year rule.** A requested `paymentDay <=
  deliveryDay` is not rejected (only equality is); it silently becomes a payment in the
  *next* year (`marketing-contracts.ts:519-531`). The signing response echoes the stored
  contract, but the rule is not explained in the tool result.
- **Counterparty standing is not on the contract surfaces.** `get_contract_terms` and
  `get_contract_settlement` do not include buyer standing, so an agent must correlate a
  separate tool to judge default risk.

## Verdict for this stage

Partially functional: the deferred term and the post-delivery collection day are exposed,
but the fee schedule is missing from the menu and there is no pre-sign quote.

## Fixes

1. Add the deferred-payment storage band to `contractFeeBandMenu` (with a per-month unit
   label, since the table is cents/bu/month, not cents/bu).
2. Add a read-only contract quote (`get_contract_quote`) that returns price, payment date,
   months deferred, storage fee and net receivable for a requested type/quantity/payment
   day without persisting.
3. Echo the resolved `paymentYearIndex` and the reason for a next-year shift in the
   `sign_marketing_contract` result.
4. Include buyer standing in `get_contract_terms`.

## Regression scenarios

- Positive: a quote for 1,000 bu deferred 3 months shows a 15,000c storage fee before
  signing.
- Negative: a caller-supplied fee or payment date override cannot change the quoted fee.

# Stage 1 — Orientation

Question: does status expose the deferred term, the storage-fee schedule, the collection day
and the counterparty standing before the sale is accepted?

## What works (source-verified)

- The deferred term is accepted and validated. `sign_marketing_contract` accepts
  `type: 'deferred_pay'` and a `paymentDay`, forwarding it to
  `src/farmbench/engine/marketing-contracts.ts#signForwardContract`
  (`src/farmbench/tools/registry/markets.ts:862`, 1038-1044). Validation requires a
  safe-integer `paymentDay` in 1..365 and `paymentDay !== deliveryDay`; a payment day
  earlier than delivery rolls into the next year
  (`marketing-contracts.ts:560-568`; invariant check
  `state/invariants.ts:1964-1988`).
- Counterparty standing is readable before signing:
  `src/farmbench/tools/registry/market-channels.ts#get_market_standing` returns
  `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales`
  (`market-channels.ts:475-495`).
- After a contract exists, terms are visible: `get_contract_terms` spreads the persisted
  contract (including `paymentDay`, `paymentYearIndex`, `receivableCents`) and attaches
  `feeBands` (`src/farmbench/tools/registry/quotes.ts#get_contract_terms`, 762-810);
  `get_contract_settlement` exposes `receivableCents` (quotes.ts:818-853).
- After delivery, a payment deadline with the receivable amount is surfaced by
  `src/farmbench/engine/observe-alerts.ts:850-866` (`contract_payment`, enabling tool
  `get_contract_settlement`).

## What is broken or missing

1. **The storage-fee schedule is not published anywhere the agent can read.**
   `src/farmbench/engine/marketing-contracts.ts#contractFeeBandMenu` (line 56-88) emits six
   bands — `hta_lock`, `hta_roll`, `hta_shortfall`, `basis_lock`, `minimum_price_premium`,
   `minimum_price_service` — and **omits** `CONTRACT_FEE_BANDS.deferredPayStorage`
   (`calibrated-finance.ts:48`). It is the same list returned by `get_contract_terms` and
   by the observation slice (`observe-views.ts:2836-2870`).
2. **The `sign_marketing_contract` description and schema never mention the deferred fee,
   the collection semantics, or the counterparty-default risk** (`markets.ts:862-870`; the
   input schema carries `paymentDay` as an undocumented key). An agent discovering the
   contract type from the catalog cannot learn that a delayed payment is priced at all.
3. **No pre-sale read exposes a deferred-pay offer/quote.** `get_market_channels`
   (`quotes.ts:283+`) exposes channel scope/capacity but no contract terms; the only place
   the deferred schedule could live (`contractFeeBandMenu`) is after signing.
4. **`get_observation` has no `contracts` slice at all before any contract exists**
   (probe: top-level keys had no `contracts`), so schedule/standing orientation depends on
   calling `get_market_standing` and `get_contract_terms` explicitly.

## Runtime probe (seed 1)

- `createRun({ seed: 1 })` starts at `{yearIndex:0, day:1, phase:'morning', ticks:0}`.
- `get_market_standing` → `{"defaults":0,"blacklistedBuyers":[],"counterpartyStanding":{},"directSales":{}}`.
- `get_observation` → no `contracts` key at all.
- `sign_marketing_contract` (`type:'deferred_pay'`, corn, 1000 bu, delivery day 10,
  payment day 40) → `OK`; the returned contract has `paymentYearIndex:0, paymentDay:40`,
  `receivableCents:0`, `status:'open'`, and no `ignoredArgs`.
- `get_contract_terms` after signing → `feeBands` kinds are exactly
  `["hta_lock","hta_roll","hta_shortfall","basis_lock","minimum_price_premium","minimum_price_service"]`
  — **no deferred-pay storage band**.
- `sign_marketing_contract` with extra `storageFeeCents` / `feeCents` args → rejected
  (`VALIDATION_ERROR`), so a caller cannot inject or waive a fee either.

## Status

- Evidence class: `runtime-probed (seed 1)` for the observable surface; `source-verified`
  for the caller chain.
- Outcome: **partially works.** The term and collection day are exposed after signing and
  the standing read works; the published storage-fee schedule is **not** exposed anywhere.
- Related findings: F-02, F-05.


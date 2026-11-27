# Findings and fixes — forward HTA min-price farmer

All findings are **source-verified**; no runtime probe was completed in this audit.

## F-01 — HTA lock is re-graded at delivery — Medium

`priceHtaContract` (`src/farmbench/engine/marketing-contracts.ts:700-751`) sets `priceCentsPerUnit` to the market spot and `htaPriced:true`. Settlement reads `htaPriced` at `:1030-1031`, but then applies `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` at `:1142-1145` plus shrink/drying at `:1093-1141`. A downgraded lot therefore pays less than the locked number, and `price_hta` does not disclose this.
**Fix:** echo `deliveryGradeAdjustmentApplies:true` in `price_hta`'s result and document that the lock fixes the reference price, not the net ticket.

## F-02 — Forward variants/fee bands are not in observation — Low

`buildObservation` (`engine/observe.ts:2280`) exposes futures/options positions (`observe-views.ts:684-699`) but no forward-offer variant slice.
**Fix:** add `forwardOffers` with `type`, `offerPriceCentsPerUnit`, `feeBps`, `basisCapCentsPerBu` and `enablingTool:'sign_marketing_contract'`.

## F-03 — No four-variant seed-1 reference case — Medium

`docs/reference/scripted-year-baseline.json` lacks a forward-variant scenario (the nearest is `futures_options_settlement` at `:95`).
**Fix:** add a scenario signing all four variants, pricing HTA, and asserting settlement status, cash/receivable and shortfall per variant.

## F-04 — Caller floor/basis are silently clamped rather than rejected — Low

`marketing-contracts.ts:555-573` clamps out-of-band floors/basis and reports `ignoredArgs` at `:564-573,682`. Cash is safe, but an agent may believe its exact terms were accepted.
**Fix:** include `rejectionCode:'TERM_OUT_OF_BAND'` alongside `ignoredArgs` for each clamped term.

## F-05 — 450 bps premium is embedded, not a visible fee line — Low

`FORWARD_PREMIUM_BPS` (`marketing-contracts.ts:129`) is applied at `:382-395,539` and realised through the contract price at settlement (`:1146`), but no receipt line names it.
**Fix:** add a `forwardPremiumCents` line to `forwardSettlementReceipt` (`:115-125,1352-1362`) for plain-forward deliveries.

## Confirmed working (no fix required)

- All four variants are accepted (`marketing-contracts.ts:406-433`) and persisted with `pricingVariant` (`:635-642`); `contractPricingType` (`markets.ts:142-146`) matches the signed variant at settlement (`:1028`).
- `MIN_PRICE_FEE_BPS` is charged at signing with a real ledger post (`:598-630`).
- `priceHtaContract` is live via `price_hta` (`markets.ts:503`) and its flag is consumed at `:1030-1031`.
- Moisture gates skip unsafe lots and excuse contract-spec rejects (`:1074-1092`).
- `settleDueForwardContracts` is live at Night (`market-system.ts:322`) and posts cash/receivables through `sellSpotLot` (`:1146-1157`).
- `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` is posted as a payable then paid from cash (`:1187-1242`).

## Fix order

1. F-01/F-03 — make the lock semantics explicit and reference-proven.
2. F-02/F-04 — surface variants and term rejections to the agent.
3. F-05 — itemise the embedded premium on the receipt.

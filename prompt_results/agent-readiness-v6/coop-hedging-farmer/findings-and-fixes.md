# 21 Findings and fixes
Runtime NOT re-probed; statuses source-verified. Historical IDs are leads only.

## F21-01 Medium — Token margin deposit resets futures liquidation clock forever
- **Where:** `src/farmbench/engine/market-system.ts#depositFuturesMargin:1164-1172` strips `marginCallDeadlineDay/marginCallYearIndex` for *any* accepted deposit; `#enforceFuturesMaintenance:1218-1253` treats missing deadline as a fresh call (deadline = today+3, notice). Depositing 1c every 3 days keeps equity below floor yet never liquidates.
- **Fix:** in depositFuturesMargin, only clear the deadline when post-deposit equity ≥ maintenance floor (compute with same mark/floor helpers as enforce); otherwise restore the original deadline (earliest). Optionally require deposit ≥ shortfall to clear.
- **Regression (+):** deposit ≥ shortfall → deadline cleared, position continues, marginCents increased once.
- **Regression (−):** deposit 1c below floor → deadline unchanged; Night at deadline → forced liquidation via futuresSettlementEntries.

## F21-02 Low — Negotiated sale quantity/lot not bound to accepted offer (historical F21-03, still open)
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale:600-608`: lotId = caller arg ‖ session.subjectId; quantity = acceptedOffer.quantity ‖ caller quantity ‖ whole lot. Farmer offers persist quantity only when supplied (negotiation.ts:415).
- **Fix:** require persisted accepted-offer quantity at open/offer time for output sessions (reject settle with PRECONDITION_FAILED naming `make_negotiation_offer quantity` when absent); ignore caller lotId/quantity (echo in ignoredArgs) and always use session.subjectId + offer quantity/unit.
- **Regression (+):** offer with quantity Q accepted → settle consumes exactly Q of subject lot at agreed price.
- **Regression (−):** accepted offer without quantity → settle refused, inventory unchanged; caller lotId of a different lot → ignored, no sale.

## Verified fixed (historical F21-01/F21-02)
Roll fee: `engine/marketing-contracts.ts#contractRollOutcome:1447-1478` — published `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, in-band caller fee honored, out-of-band → `ignoredFeeOverride:true`. Cancel fee: `#contractCancelOutcome:1513-1548` — same pattern vs `htaShortfallCancellationFeeCentsPerBu`. Both match prompt post-remediation note; no current-source override mint path found in read code.

## Verified not findings
Option expiry double-premium: prevented by `optionSettlementCashFlowCents:473-498`. Coop manual vs Night call double-settle: scheduled item removed on manual settle (finance.ts:1955-1957). Patronage double-pay: once/year + patronizedBushels ledger (transfers-night.ts:66-85). Forward Night caller live (market-system.ts:427). Negotiation reservation hidden/seeded (negotiation.ts:181,305) with band enforced at settle (advanced-systems:624).

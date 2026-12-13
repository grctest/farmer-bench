# Equipment dealer - findings and fixes

Severity: Critical / High / Medium / Low. All findings are source-verified; none is runtime-probed. Fixes are proposals; no source was modified.

## EQD-01 (Medium) - No agent-facing machine-specific purchase quote; `equipmentId` is ignored

Evidence:
- `src/farmbench/engine/quote.ts#EquipmentDealerQuoteInput:29-36` accepts `equipmentId`, but `equipmentDealerQuote:56-118` never reads it: the equipment comes from `dealerEquipmentRecommendation` (`:68-75`).
- `equipmentDealerQuote` has four live callers: `registry/machinery.ts:924` (uses only `dealerQuote.ignoredArgs`), `registry/machinery-auction.ts:38,135,359` (relist uses `relistFeeCents` at `:364`).
- The actual purchase charge is computed independently from `equipment.purchase_price_cents`/`usedPrice` plus `factoryOptionsAdjustments` (`registry/machinery.ts:909-915`).
- There is no registered tool that returns an equipment quote to the agent (grep of tool names: only spot/cull/calf/auction/elevator/custom quotes).

Impact: the dealer persona says the agent can "request a repair or purchase quote", but a pre-purchase quote for a chosen machine cannot be obtained: the quote is advice-driven, not request-driven, and the purchase price shown after the fact can differ by options. The quote authority is not the charge authority.

Fix: read `equipmentId`/`machineId` in `equipmentDealerQuote` and expose it through a read-only quote tool (or return the quote from `buy_machine` as a dry-run). Make the purchase charge and the quote share one row-price computation.

Regression scenarios:
- Positive: quote machine X, then buy X with no options -> quoted and charged prices match.
- Negative: a forged `priceCents` argument is ignored and echoed.

## EQD-02 (Low) - Prompt figures drift from the catalog

Evidence:
- Lead times: `catalog/data/equipment.json` has per-machine `lead_time_days` in {0,7,14,21,28,35,42}; `equipmentLeadTimeDays` falls back to T3 28 / T2 14 / specialist 28 (`machinery.ts:698-721`). The prompt says exactly 7/14/21/28/35/42 by tier.
- Financing: `dealerFinancingTerms` (`registry/machinery.ts:366-411`) prices `dealer_financing` at prime 8% + rating spread (A 2.5 / B 4 / C 6 pts), term `CREDIT_PRODUCT_TERM_DAYS.dealer_financing` = 1,095 days (`credit.ts`). The prompt says 800 bps over 365 days.

Impact: documentation drift; the engine is internally consistent.

Fix: update the prompt/design copy (do not edit catalogs in this audit).

Regression scenarios:
- Positive: the status quote reports the same rate as the issued term loan.
- Negative: a caller-supplied `rateBps` is ignored.

## EQD-03 (Low) - Dealer interactions are standing-neutral

Evidence: `PUBLISHED_ADVICE_SOURCES` dealer row has `sellsRecommendation: true` (`info-network.ts:106-114`) and `get_advice` publishes `conflictOfInterest` (`registry/info-advice.ts:775`). No `record*Reputation` or band write exists in the advice or machinery purchase path.

Impact: the seller conflict is disclosed and biases the recommendation (`equipment-advice.ts:52-66`) but does not move any counterparty standing. That is honest, and flagged explicitly as requested.

Fix: none required; if a band is added it must be persisted with a live caller.

Regression scenarios:
- Positive: a dealer recommendation does not silently improve a buyer band.
- Negative: if documented, a purchase must move exactly that band once.

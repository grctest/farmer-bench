# Stage 6 — Pricing and reputation

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

Caller-supplied prices are ignored everywhere they could touch economics:
`equipmentDealerQuote` lists and echoes them in `ignoredArgs`, `sell_machine`
re-echoes them, `repair_machine` has no price argument at all, and auction
reserve is the only caller price but only gates settlement. Purchase prices come
from the catalog row plus `MACHINE_FACTORY_OPTIONS`; repair prices come from
`machineRepairQuote` → `dealerRepairQuoteCents` → `repairQuoteCents`; auction
and failed-sale fees come from `auctionSettlement` and
`AUCTION_RELIST_COST_CENTS`; financing comes from
`dealerFinancingTerms` → `creditRateBps('dealer_financing', rating,
DEFAULT_PRIME_PCT)` over `CREDIT_PRODUCT_TERM_DAYS.dealer_financing = 1095`.
The created `equipmentDealerQuote` is *not* the actual purchase/repair charge
authority and its recommendation can disagree with the purchase (EQD-01); a
D-rated farm sees a C-rated financing quote that underwriting would refuse
(EQD-04).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Caller price rejection | `buy_machine`, `sell_machine`, `list_machine_auction` accept price-like keys in schema fallback; `equipmentDealerQuote` ignores `priceCents`, `price_cents`, `price`, `rateBps`, `rate_bps`, `rate`, `newPriceCents`, `usedPriceCents`, `relistFeeCents`, `repairQuoteCents` | Phase `M/A/E` for the mutating tools | `ignoredArgs = IGNORED_PRICE_KEYS.filter(...)`; `buy_machine` adds forged `machineId`; `sell_machine` uses `IGNORED_SELL_MACHINE_PRICE_KEYS` | No caller price enters state | Ignored keys returned in `ignoredArgs` | No effect | `src/farmbench/engine/quote.ts#equipmentDealerQuote`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Purchase price | `buy_machine` | Tier gate; cash/financing checks; horizon gate | `costCents = (used ? used_price : purchase_price) + factoryOptionsAdjustments.priceCents`; posting `equipment` debit / `cash` credit | Machine persists `purchaseCostCents`, `fullConditionValueCents`, `resaleValueCents`, options, calibration | `purchasePriceCents`, `optionsPriceCents`, `dealerQuote`, `ignoredArgs` | One balanced posting; loan proceeds credit cash then the purchase debits it back | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`, `#factoryOptionsAdjustments` | source-verified |
| Repair price | `repair_machine` (`machineId`, `conditionGain`, `vendor: dealer|yard`, `workerId`, `express`; Typed closed schema) | Phase `M/A/E`; yard needs worker skill ≥ 0.5 and stocked `spare-parts` | `machineRepairQuote` → `dealerRepairQuoteCents` (NAV-consistent basis) → `repairQuoteCents`; yard halves the quote plus parts; express ×1.5 | `repairMachine` condition write, `readyTick`, `repairVendor`, `repairResumeWorkOrderIds`; once-keyed ledger | `repairQuote` record in response; `REPAIR_ALREADY_PENDING`/`ALREADY_SETTLED` refusal | Labour leg posts to cash/repairs, parts leg to inventory credit | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `#machineRepairQuote`, `#repairQuoteCents` | source-verified |
| Auction/relist fees | `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`; reserve optional integer | Phase `M/A/E`; lien/herd/work-order gates | `auctionSettlement` applies 3% commission + 15,000c transport; failed reserve posts 7,500c once (`auction-failed-fee:<listingId>`, `relistCostCents`); relist charges 0 | Listing status `open`/`sold`/`not_sold`/`relisted`/`withdrawn`; `relistCostCents` stamp | `MACHINE_AUCTION_UNSOLD` / `MACHINE_AUCTION_SOLD`; codes `NEEDS_RELIST`, `AUCTION_STATE`, `AUCTION_CLOSED`, `AUCTION_LIMIT_EXCEEDED` | Failed fee debits `contractor_expense` credits `cash`, once; sale proceeds post net via `applyEffects` | `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Dealer financing | `buy_machine` with `financed: true`; `request_credit(product: 'dealer_financing')` | Requires non-D rating, approved decision, cap and available cash for the posted price | `dealerFinancingTerms` returns `rateBps = creditRateBps('dealer_financing', rating, 8.0)`, `termDays = 1095`, `lagDays = decision.lagDays`; loan id `equipment-loan-<machineId>-<seq>`; `issueTermLoan` | Term loan persists with `annualInterestBps`, `balanceCents`, `dueYearIndex/Day`; `equipment_purchase_seq` increments; a duplicate loan id → `DUPLICATE_FINANCING` | `financing` block; `NO_NEW_CREDIT`, `LOAN_LIMIT_EXCEEDED`, `DUPLICATE_FINANCING` | `issueTermLoan` posts cash debit/term_loan credit; purchase posts equipment debit/cash credit; Night `accrueTermLoanInterest` capitalizes daily interest | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/credit.ts#creditRateBps`, `#DEFAULT_PRIME_PCT`, `#CREDIT_PRODUCT_TERM_DAYS`, `#RATING_SPREAD_PCT`; `src/farmbench/engine/finance.ts#issueTermLoan`, `#accrueTermLoanInterest` | source-verified |
| Conflict cannot override price | Dealer conflict flag in `get_advice`/`get_machinery_status` | n/a | No price formula reads `sellsRecommendation`; it only enters the source-quality multiplier | n/a | `conflictOfInterest`/`sellerConflict` disclosed | No price change | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier`, `#adviceConflictDiscount`; `src/farmbench/engine/quote.ts#equipmentDealerQuote` | source-verified |
| Standing cannot mint a discount | n/a | n/a | No `reputationPriceMultiplier` or `counterpartyReputationMultipliers` call exists in the dealer/machinery/quote paths; catalog prices are fixed | n/a | n/a | No discount | `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/quote.ts` (no reputation callers) | source-verified |
| Quote authority mismatch | `buy_machine` returns `dealerQuote`; `equipmentDealerQuote` computes an independent recommendation | `equipmentDealerQuote` not called by `get_advice` or `repair_machine`; called by `buy_machine` and the three auction tools only as response context | `equipmentDealerQuote` derives a random recommended `equipmentId`/`newOrUsed` from the catalog, ignoring the requested `equipmentId`; the purchase uses the catalog/options price directly | n/a | `dealerQuote.equipmentId` can differ from the purchased machine | No effect on charge | `src/farmbench/engine/quote.ts#equipmentDealerQuote`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| D-rated financing quote | `equipmentDealerQuote.financing` | Read-only quote computed inside `buy_machine` and auctions | `quoteRating = rating === 'D' ? 'C' : rating`, so a D farm sees 1,400 bps terms; `dealerFinancingTerms` would return `NO_NEW_CREDIT` | n/a | Misleading financing preview on a D-rated farm | No charge | `src/farmbench/engine/quote.ts#equipmentDealerQuote`; `src/farmbench/tools/registry/machinery.ts#dealerFinancingTerms` | source-verified |

## Trace

1. **Purchase.** `buy_machine` computes `costCents` from the catalog row and
   factory option deltas, ignores every caller price key (echoing
   `ignoredArgs`), and posts one balanced `equipment`/`cash` entry via
   `applyEffects` → `postLedgerEntry`. If `financed`, it first calls
   `dealerFinancingTerms` and `issueTermLoan`.
2. **Financing math.** For the default B rating: `creditRatePct` = prime 8.0% +
   spread 4.0% = 12.0% → 1,200 bps; term = 1,095 days; due date is computed by
   integer day arithmetic from the order clock + `lagDays` + `termDays`.
3. **Repair.** `repair_machine` creates one `machineRepairQuote` record from
   `machineRepairQuote`, which calls `dealerRepairQuoteCents` on the realistic
   resale basis; the same record's `labourCents` is posted. `express` applies
   the published multiplier, `vendor: 'yard'` halves the quote and requires a
   stocked part and a skilled worker.
4. **Auction.** `list_machine_auction` stores the listing; settlement draws the
   seeded hammer from `machineryAuctionQuoteFor` (capped by the persisted NAV
   mark plus ±10% noise) and, on a failed reserve, posts the flat
   `AUCTION_RELIST_COST_CENTS` once, stamping `relistCostCents`. Relisting only
   reopens the listing.
5. **Quote.** `equipmentDealerQuote` ignores caller price keys and produces an
   independent advice-driven `dealerQuote`; it is not used to compute the
   purchase or repair charge.

## Defects touching this stage

- **EQD-01 (Medium):** the quote authority is advice-driven and not the charge
  authority; `equipmentDealerQuote` is only response context in `buy_machine`
  and the auction tools, and is unused by `get_advice` and `repair_machine`.
- **EQD-04 (Low):** `equipmentDealerQuote.financing` fabricates C-rated terms
  for a D-rated farm that underwriting will refuse.

## Evidence class

`source-verified`. The existing ED-01/ED-05/ED-06 test expectations (loan rate,
term, duplicate financing refusal) are `committed-artifact`; not executed.


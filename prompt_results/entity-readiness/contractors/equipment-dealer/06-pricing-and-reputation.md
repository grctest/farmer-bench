# Stage 6 - Pricing and reputation

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Do quote amounts come from `equipmentDealerQuote` and `dealerRepairQuoteCents` rather than the caller? Are auction and relist fees charged exactly? Is the dealer-financing equipment loan 800 bps prime plus rating spread over 1,095 days? Can the seller conflict override price, or standing mint a discount?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| New/used purchase price | `buy_machine` | phase `M/A/E` | `costCents = (used ? used_price_cents : purchase_price_cents) + factoryOptionsAdjustments(ids).priceCents`; nine price-like caller keys are echoed, never read | none | `purchaseCostCents` on the machine; ledger debit `equipment` = cost | `purchasePriceCents` returned | one balanced `equipment`/`cash` posting (or loan-funded) | `src/farmbench/tools/registry/machinery.ts#buy_machine` (866-878, 890-892, 1250-1267) | source-verified (committed-artifact: `tests/dealer-quote.test.ts`) |
| Dealer quote authority | `equipmentDealerQuote` | exported engine helper | returns catalog new/used price, `dealerRepairQuoteCents`, relist constant and financing; ignores caller price keys | none | none | echoed as `dealerQuote` | **not settled by any caller** - the purchase posts its own price | `src/farmbench/engine/quote.ts#equipmentDealerQuote` (57-120) | source-verified (EQD-01) |
| Repair price | `repair_machine` | phase `M/A/E` | `machineRepairQuote` -> `dealerRepairQuoteCents(machine, gain, express)` for the dealer labour leg; yard is half plus stocked part | machinery Night pass resumes paused orders on repair completion | `repairQuote` record on the machine; once-key `repairLedgerOnceKey`; invariants after | `chargedQuoteCents`, `publishedQuoteCents`, `quoteNote` | `repairs` debit = parts + labour; cash credit = labour; inventory credit = parts | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (1062-1072), `#machineRepairQuote` (1129-1172), `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (57) | source-verified |
| Auction sale/fees | `settle_machine_auction` | phase `M/A/E` | hammer from `auctionRealisedGrossCents`; on success `auctionSettlement` nets 3% commission and 15,000c transport; on reserve failure posts 7,500c once and stamps `relistCostCents`; relist posts nothing | none | `machineAuctions[]`; `assertAuctionSeams` bounds ids and cents | result publishes gross, commission, transport, proceeds, gain/loss, `relistFeeCents` | cash proceeds; equipment credit; gain/loss balancing entry | `src/farmbench/engine/machinery.ts#auctionSettlement` (2106-2125), `#AUCTION_RELIST_COST_CENTS` (1829), `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` (130-386), `#relist_machine_auction` (388-512) | source-verified (committed-artifact: `tests/dealer-quote.test.ts`) |
| Dealer-financing rate/term | `buy_machine { financed:true }` and `request_credit { product:'dealer_financing' }` | `M/A/E` / `M/A/E` | rate `creditRateBps('dealer_financing', rating, DEFAULT_PRIME_PCT)` = `800 bps +` A 250 / B 400 / C 600; term `CREDIT_PRODUCT_TERM_DAYS.dealer_financing = 1095`; `issueTermLoan` then applies `lenderStandingTermFactor` | Night `interestAccrualNight` capitalizes daily; `serviceDueTermLoans` repays at maturity | `TermLoanState` persisted; ledger `term_loan` must equal loan balances | loan id, rate, term, due date returned | interest debit/term_loan credit nightly; repayment debit/credit | `src/farmbench/engine/credit.ts#creditRateBps` (893-899), `#RATING_SPREAD_PCT` (81-85), `#DEFAULT_PRIME_PCT` (909), `#CREDIT_PRODUCT_TERM_DAYS` (817-828), `src/farmbench/engine/finance.ts#issueTermLoan` (435-496), `#accrueTermLoanInterest` (513-569) | source-verified (committed-artifact: ED-05 rate test) |
| Caller cannot set price | `buy_machine`, auction, repair | closed schemas | price keys are echoed in `ignoredArgs`; `validateToolArgs` admits only echoed known keys | none | none | `ignoredArgs` | none | `src/farmbench/runner/tool-validation.ts#ECHOED_SOURCE_ARG_KEYS` (112-116), `#CALLER_ATTESTATION_ARG_KEYS` (77-95) | source-verified |
| Seller conflict and standing | purchase terms | dealer not in `COUNTERPARTY` | conflict changes advice quality only; catalog price is not standing-scaled; financing rate is standing-scaled by the lender factor at issue | none | neutral dealer score 50 | conflict flag | no price override | `src/farmbench/engine/info-network.ts#adviceConflictDiscount` (479-482), `src/farmbench/engine/credit.ts#lenderStandingTermFactor` (902-905) | source-verified (EQD-04, EQD-15) |

## Full trace

1. The purchase price is read from the catalog row plus option prices; every price-like caller argument is discarded and echoed. The repair charge comes from `machineRepairQuote`, whose dealer leg is exactly `dealerRepairQuoteCents`, and the auction fee path is fixed constants.
2. `equipmentDealerQuote` exists and ignores caller prices, but it is a readout: `buy_machine` uses it only for `ignoredArgs`, the auction tools use its relist constant, and no handler settles its new/used/repair/financing values. Its recommendation is independent of the `used` flag the purchase uses (EQD-01).
3. Dealer financing is priced from prime 8.0% plus the rating spread over a 1,095-day term, both in `buy_machine` and in `request_credit`. The two entry points do not share a cap (EQD-03), and the quoted rate omits the lender-standing adjustment applied when the loan is persisted (EQD-04).
4. The seller conflict cannot override price: it only discounts advice fidelity and shifts the new/used draw. The dealer has no standing identity; the only standing-scaled term is the lender factor on the loan, not a dealer discount on the machine.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | Price, financing, fees and ignored args are returned. |
| Reachable | **Pass** | No gate. |
| Executed | **Pass (source-verified)** | Real postings through `applyEffects`/`postLedgerEntry`. |
| Effective | **Partial** | Prices settle, but the quote authority is not the charge authority; financing quote and charge can differ. |
| Observable/recoverable | **Pass** | Every refusal names amounts and enabling tool. |
| Settled/durable | **Pass (source-verified)** | Balanced entries; once-keyed repair and failed fee. |
| Repeatable/economical | **Partial** | Used economics are adverse (stage 12). |

## Findings touched

- EQD-01 (Medium): quote not charge authority.
- EQD-03 (Medium): two dealer-financing caps.
- EQD-04 (Medium): quoted rate differs from persisted loan rate.
- EQD-13 (Low): failed-sale fee account classification.
- EQD-15 (Low): no dealer counterparty identity.

## Verdict

**Partial** (source-verified). Prices and fees are state-derived and caller-proof, and the financing constants match 800 bps + spread / 1,095 days; the quote is not the settlement authority, and the financing surface is inconsistent between entry points and between quote and charge. No runtime claim is made.

# Stage 6 — Pricing, fees and reputation-based pricing

**Verdict: Partially functional.** Purchase price, used price, repair quote, auction commission and relist fee are state/catalog-derived, but two parallel financing paths price the "dealer" loan differently and the auction preview accepts caller-supplied price inputs.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All pricing/quote tools are single registered entries; buy/repair/auction/relist schemas available. |
| Reachable | Pass | Cash and loan-limit checks are the only gates. |
| Executed | Pass (source-verified) | Prices computed in handlers from catalog/state; no caller price reaches settlement. |
| Effective | Partial | Settlement math is correct; the two loan paths disagree and the preview quote is caller-controlled (ED-05, ED-10). |
| Observable + recoverable | Partial | `get_auction_quote` can mislead before listing; enabling tools are surfaced. |
| Settled + durable | Pass | Fees post once through `applyEffects`/`postLedgerEntry`. |
| Repeatable + economical | Partial | Below-market, no-underwriting financing is repeatable; economic viability not probed. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine`, `repair_machine`, `sell_machine`, `list/settle/relist_machine_auction`, `get_auction_quote` | `src/farmbench/tools/registry/machinery.ts:309, 511`; `src/farmbench/tools/registry/machinery-repair.ts:33`; `src/farmbench/tools/registry/machinery-auction.ts:29, 115, 321`; `src/farmbench/tools/registry/quotes.ts:403` | source-verified |
| Registration / availability | All phase `M/A/E` (reads `*`) in domain `machinery`/`markets`; one entry each | registry files above; `src/farmbench/tools/registry.ts:113-193` | source-verified |
| Handler | New price = catalog `purchase_price_cents` + `factoryOptionsAdjustments`; used = `used_price_cents` + options; repair = `dealerRepairQuoteCents`; sell/auction = `auctionSettlement` | `machinery.ts:352-354`; `machinery-repair.ts:181-196`; `machinery.ts:550-552`; `machinery-auction.ts:224` | source-verified |
| Engine mutation | Equipment debit / cash credit; repair debits `repairs`, credits `inventory` for consumed part; relist debits `contractor_expense` 7,500¢ | `machinery.ts:463-480`; `machinery-repair.ts:236-262`; `machinery-auction.ts:388-405` | source-verified |
| Scheduler / Night caller | None for pricing; repair readiness uses `readyTickAfterDays` consumed by scheduler | `machinery-repair.ts:217-233`; `src/farmbench/engine/machinery.ts:644-653` | source-verified |
| Persisted state + invariants | Machine `purchaseCostCents`, `resaleValueCents`, `fullConditionValueCents` safe integers; ledger cash = finance cash | `src/farmbench/engine/state/invariants.ts:696-710, 896-905` | source-verified |
| Observation / alert | `get_machinery_status` shows `saleQuoteCents`, `bookValueCents`, `conditionAtResaleCents`; auction listing shows reserve/hammer | `machinery.ts:291-299`; `machinery-auction.ts:207-221` | source-verified |
| Ledger / NAV settlement | Commission 3% + transport 15,000¢ netted in `auctionSettlement`; relist fee 7,500¢; loan principal posted cash/term_loan | `src/farmbench/engine/machinery.ts:1107-1115, 1300-1319`; `src/farmbench/engine/finance.ts:391-418` | source-verified |
| Loan pricing | `buy_machine(financed:true)` uses local constants `800` bps / `365` days; `request_credit('dealer_financing')` uses `DEFAULT_PRIME_PCT=8` + rating spread + 2-day lag + 1095-day term | `src/farmbench/tools/registry/machinery.ts:79-80, 400-416`; `src/farmbench/engine/credit.ts:62, 67-71, 625-634`; `src/farmbench/tools/registry/finance-credit.ts:63-80` | source-verified |
| Seller conflict vs. price | `sellsRecommendation` never enters any pricing helper; no negotiation profile has `counterparty_kind: dealer` | `src/farmbench/engine/info-network.ts:36-37, 326`; `src/farmbench/catalog/data/negotiation/profiles.json` | source-verified |

## Full trace

Purchase price is catalog-derived (`machinery.ts:352-354`), not caller-supplied; `costCents` is validated against cash (`machinery.ts:418-424`) and loan limit (`:384-399`). Repair quote flows `dealerRepairQuoteCents → repairQuoteCents(resaleValueAtCondition(...))` (`src/farmbench/engine/machinery.ts:605-615`) and cash charge equals that quote for dealer repairs (`machinery-repair.ts:186-196`). Auction settlement applies `3%` commission and 15,000¢ transport exactly (`machinery.ts:1107-1115, 1300-1319`), and relist charges a flat 7,500¢ (`machinery-auction.ts:381-412`). Buyer/counterparty standing cannot mint a discount: `COUNTERPARTY` has no dealer key (`src/farmbench/engine/reputation.ts:18-28`) and no dealer reputation multiplier is read in `buy_machine`.

**Defects:** ED-05 — the immediate `buy_machine` loan is 800 bps / 365 days with no credit decision or lag, while the advertised `dealer_financing` product goes through `request_credit` with prime+rating spread, a 2-day lag and a 1095-day term; the 800/365 constants are tool-local (`machinery.ts:79-80`), not catalog/engine authority, and `engine/quote.ts#equipmentDealerQuote` does not exist (ED-11). ED-10 — `get_auction_quote` accepts `bookCents` and `condition` from the caller (`quotes.ts:426-439`), producing a misleading pre-listing estimate even though settlement itself uses state.

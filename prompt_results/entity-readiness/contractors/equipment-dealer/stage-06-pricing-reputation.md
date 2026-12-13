# Stage 6 - Pricing and reputation

Verdict: **Partially functional.** Repair quotes, relist fees and financing are code-derived and caller-proof, but there is no machine-specific purchase quote.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Caller price keys are ignored and echoed | `quote.ts#IGNORED_PRICE_KEYS:16-27`, `ignoredArgs:61-63`; `registry/machinery.ts:924-930` | source-verified |
| Repair quote is the NAV-consistent authority | `machinery.ts#dealerRepairQuoteCents:1098-1113`; `#machineRepairQuote:1174-1230` | source-verified |
| Relist fee is 7,500c and charged once | `AUCTION_RELIST_COST_CENTS:1907`; `machinery-auction.ts:359-450` | source-verified |
| Auction commission and transport are published | `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000` (`machinery.ts:1890-1905`) | source-verified |
| Dealer financing is rating-priced | `dealerFinancingTerms` (`registry/machinery.ts:366-411`) | source-verified |
| Quote ignores the requested `equipmentId` | `equipmentDealerQuote` never reads it (EQD-01) | source-verified |
| No standalone purchase-quote tool | tool-name grep | source-verified |
| Standing cannot mint a discount | no reputation read in the pricing path | source-verified |

## Trace

`repair_machine` -> `machineRepairQuote` -> ledger. `buy_machine` -> catalog price + options -> ledger (quote used only for ignored args). `relist_machine_auction` -> `equipmentDealerQuote.relistFeeCents`.

## Notes

- EQD-01 and EQD-02 are the pricing gaps; no caller-controlled economics was found.

# 10 — Resale, auction and NAV

## Scope

At condition 60 the published resale is 700,000¢, but a real sale must price
the actual condition; `resaleValueAtCondition` and `auctionRealisedGrossCents`
must be live callers; auction fees/terms computed from source; cash/NAV post
once; worn/grounded header fetches less than maintained; sold header removed
from inventory; scoring counts disposal.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Condition-driven resale | `sell_machine` | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#machineSaleQuoteCents`, `#realisticResaleValueCents` | source-verified | Pass — quote = condition × full-condition basis × hours/age haircut |
| Opening 700,000¢ persisted | scenario | `scenario.ts#buildStartingState` → `withRecomputedResale` | source-verified; committed-artifact F-01 | Pass — condition 60 → 700,000¢ persisted (same-day quote) |
| Auction pricing live | `list_machine_auction` / settle | `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`; `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor` | source-verified | Pass — hammer bounded by persisted mark × (1 + noise), then commission 3% and 15,000¢ transport |
| Fees from source | `sell_machine` / auction | `auctionSettlement`; `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15000` | source-verified | Pass — buyer terms not caller-supplied; price-like args echoed in `ignoredArgs` |
| Cash/NAV post once | sale | `applyEffects` equipment/cash + `sellMachine`; `postLedgerEntry` | source-verified | Pass — book value credits equipment; gain/loss posted once |
| Sold header removed | sale | `sellMachine` filters inventory; `closeMachineAuctionListings` | source-verified | Pass |
| Worn/grounded fetches less | pricing | condition and hours scale `resaleValueAtCondition` / appraisal | source-verified | Pass |
| Leased cannot sell | `sell_machine` / auction | `LEASED_MACHINE` refusal | source-verified | Pass |
| NAV includes header | `scoreFarmRun` | `src/farmbench/engine/scoring.ts#scoreFarmRun` (computeNav of machinery resale) | source-verified | Pass — machinery resale included in NAV basis |
| Auction listing state | state | machine auction listings; invariants check | source-verified | Pass — a listed header is persisted and clamped by authority ceiling |

## Trace

`sell_machine` computes `machineSaleQuoteCents` from the persisted machine
(condition + full-condition basis + hours/age haircut), nets
`auctionSettlement` (3% commission + 15,000¢ transport), posts one balanced
ledger entry and removes the header via `sellMachine`. Caller price labels are
ignored and echoed. `list_machine_auction`/settlement uses
`machineryAuctionQuoteFor` → `auctionRealisedGrossCents`, bounded by the
persisted NAV mark × (1 + `AUCTION_MARKET_NOISE_PCT`) so an auction cannot
mint NAV above the existing mark. `scoreFarmRun` folds the persisted machinery
resale into terminal NAV.

## Defects

- No entity-specific defect found. (The opening anchor equals the same-day
  quote per `withRecomputedResale`; a worn/grounded header quotes less.)

## Runtime status

Not re-probed.

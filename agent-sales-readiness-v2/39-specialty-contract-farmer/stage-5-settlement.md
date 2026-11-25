# Stage 5 — Settlement

The programme premium and premium-vs-feed price must post real cash or receivables and be reconcilable by the agent. Current source posts balanced cash and uses the engine quote; buyer standing and receivables remain untouched.

## What works

- `identityPreservedSettlementCents` (`src/farmbench/engine/specialty-contracts.ts:318-337`) returns `quantity × commodityPrice + ipPremiumCents(...)` when `passedSpec`, otherwise `quantity × failedLotPriceCents(price)` at the published 40¢ discount (`:290,293-307`). Its live caller is `markets-specialty.ts:1088-1095` with the engine-derived premium.
- `postSpecialtySettlement` (`markets-specialty.ts:1367-1402`) posts a balanced `cash` debit / `crop_sales` credit and rebuilds `finance.cashCents`; NAV counts cash (`src/farmbench/engine/scoring.ts:404,490-511`). The payable is `max(amount, ipSettlementCents) − oversupplyDiscount` (`:1101-1105`), so the higher premium-bearing figure is actually paid.
- Malting settlement also posts through `postSpecialtySettlement` (`:1231-1245,1264+`) using `maltingBarleySettlementCents` (`specialty-contracts.ts:458-480`). [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]
- `contractSettlementCents` clamps discounts internally (`specialty-contracts.ts:164-178`), so the ledger cannot be inflated by a negative caller discount.

## What is broken or missing for an AI agent

- `postSpecialtySettlement` has no `recordSaleReputation` call (grep across `markets-specialty.ts` finds none) and does not pass `counterpartyScore` into `settledLotPriceCents` (`:1012-1035` omits it). Buyer standing stays neutral, unlike spot (`markets.ts`) and elevator (`logistics.ts:1205`) sales. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- Slot bookings in `postSpecialtySettlement` (`:1415-1436`) write `directSales` counters and a `slotWalkIn` flag with no cash penalty or receivable for a missed window; the v1 "walk-in costs nothing" gap persists.
- The result reports `ipSettlementCents` and `payableCents` but no reconciliation to the actual `cashCents` delta, so an agent cannot falsify a settlement bug by comparing them.
- No receivable is created for deferred specialty payment; all premium lands immediately in cash.

## How to fix

1. Call `recordSaleReputation(state, buyer, payableCents)` when `buyer` is present and pass the score into the quote via `counterpartyScore`.
2. Price missed slots/walk-ins through the existing delivery-window standing/penalty helper and post a payable/receivable where applicable.
3. Echo `cashBeforeCents`/`cashAfterCents` in settlement data and assert equality with `payableCents` in a seeded test. [[lat.md/finance#Ledger]]

## Evidence

`specialty-contracts.ts:290-337,458-480`; `markets-specialty.ts:1012-1035,1088-1105,1231-1245,1367-1436`; `scoring.ts:404,490-511`; `logistics.ts:1205`; `tests/unit/tools/wave-b-premiums.test.ts`. Source-verified; probe unavailable. [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]

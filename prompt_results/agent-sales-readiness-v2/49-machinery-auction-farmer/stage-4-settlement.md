# Stage 4 - Settlement

Question: `auctionSettlement` - is the hammer posted to cash and the machine removed from state?

## What works

- On a cleared reserve, `settle_machine_auction` calls `auctionSettlement(realised.grossCents)` (`src/farmbench/tools/registry/machinery-auction.ts:252-300`; `src/farmbench/engine/machinery.ts:2183-2200`): 3% commission (`AUCTION_COMMISSION_RATE`) plus `AUCTION_TRANSPORT_CENTS = 15_000`, net floored at 0.
- It posts a balanced ledger entry (`cash` debit for proceeds, `equipment` credit for book, `other_income` gain or `equipment_disposal_loss` loss) and removes the machine from `machinery.machines` in the same return (`machinery-auction.ts:254-330`).
- The listing is stamped `sold` with `realisedPriceCents`, and the response reports gross, commission, transport, proceeds, gain/loss.
- Pre-settlement guards: unknown listing, closed listing, `not_sold` needing relist, unknown machine (closes the listing), `MACHINE_IN_USE` for live work-order binding (`machinery-auction.ts:145-215`), and `SALE_REQUIRES_LIEN_RELEASE` (`machinery-auction.ts:205-220`).

## What is broken or missing

- No settlement defect: the hammer is the cash authority and the machine is removed.
- The same NAV-vs-cash split as the direct sale exists because NAV reads stored `resaleValueCents` while the auction pays the hammer (which has no used-sale haircut, FB-49-02). The direction differs by machine, so it is a valuation inconsistency rather than a one-way overstatement.

## Fix

No fix in this stage; see FB-49-02.

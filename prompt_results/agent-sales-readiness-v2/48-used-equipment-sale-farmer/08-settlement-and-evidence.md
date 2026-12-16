# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A sale posts cash, removes the machine, books the gain/loss and closes any auction listing in one call (`tools/registry/machinery.ts:1530-1620`), so cash and NAV move in-season with no seed dependence beyond condition/age.
- **source-verified** Refusals (leased, lien, in-use) return the unchanged state with enabling tools.
- **committed-artifact** `lat.md/machinery-labor.md#Machinery wear` and `#Acquisition and auctions` document the condition/resale basis and the auction commission.
- **committed-artifact** The machinery auction path has its own committed tool entries (`machinery-auction.ts#auctionToolEntries`).

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the cash/gain/NAV movement is traced from the handler.
- **source-verified** No paired lens isolates `sell_machine` vs `list_machine_auction` in the lifecycle drivers.

Verdict: real cash, real NAV effect, real work-order binding; the remaining risks are engine-boundary trust in `sellMachine` and quote/book staleness.

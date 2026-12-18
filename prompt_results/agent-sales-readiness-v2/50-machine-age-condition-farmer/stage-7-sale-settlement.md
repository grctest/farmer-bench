# Stage 7 - Sale settlement

**Question:** call the machine sale tool; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.

**Status: engine quote is authoritative; the marks across sale surfaces disagree and a failed listing cannot be withdrawn.**

## What the docs promise

`lat.md/machinery-labor.md#Acquisition and auctions` says `auctionSettlement` settles auctions, `auctionMeetsReserve` and `auctionRealisedGrossCents` decide the sale, and caller price labels are echoed rather than read. `lat.md/tool-domains.md#Ignored argument policy` says no argument may be silently ignored.

## What the code does (live chain)

- Direct sale: `src/farmbench/tools/registry/machinery.ts#sell_machine` (`machinery.ts:1460-1604`). It checks machine existence, lease, lien (`lienSaleGuard`), bound work orders, then `grossCents = machineSaleQuoteCents(machine, state.clock)` and `auctionSettlement(grossCents)` (`1520-1524`). Caller price keys are echoed via `IGNORED_SELL_MACHINE_PRICE_KEYS` (`619-630`), and the dispatcher centrally appends any `REJECTED_PRICE_ARG_KEYS` the handler missed through `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs` (`dispatcher.ts:157-184`).
- Auction: `list_machine_auction` (`machinery-auction.ts:31-127`), `settle_machine_auction` (`132-385`), `relist_machine_auction` (`390-511`). Settlement computes `bookCents = fullConditionValueCents(machine)` and `auctionRealisedGrossCents`, gates the reserve, posts the hammer net of 3% commission and 15,000c transport, removes the machine and marks the listing `sold`. A failed reserve marks `not_sold` and posts `AUCTION_RELIST_COST_CENTS` once (`237-290`). Relisting is free (`489-509`).
- Preview: `get_auction_quote` (`quotes.ts:529-609`) uses the same `fullConditionValueCents` + acquisition date + `auctionRealisedGrossCents` as settlement; the observation preview does not (`observe-views.ts:1507-1518`).
- No dealer counterparty exists in `src/farmbench/engine/reputation.ts#COUNTERPARTY`, and the auction tools never touch standing, so a machine sale is standing-neutral.

## What works

- Caller price authority is rejected. Probe P2 called `sell_machine` with `salePriceCents: 99,999,999`; the result was `OK` with `proceedsCents: 413,106` and `ignoredArgs: ["salePriceCents"]`. The number never entered the quote.
- Both outlets are engine-derived, post balanced ledger entries and remove the machine; the auction reserve only gates the engine hammer, it cannot set it.
- Lien release, machine-in-use and leased-machine refusals are explicit with enabling tools.
- The failed-sale fee is once-keyed by the listing stamp, so relisting cannot double-charge.

## What is broken or missing for an AI agent

1. **Two outlets price the same machine ~2-2.6x apart.** `sell_machine` applies the 25% used-sale haircut through `machineSaleQuoteCents`; `settle_machine_auction` does not (`auctionRealisedGrossCents` has no haircut). Probe P1: auctioning `utility_tractor_75` produced 891,352c net cash and a measured +552,744c NAV profit, while that machine's carried resale was 337,500c (P2 readout). The direct sale of the same machine would realise 312,375c from source constants (`337,500 * 0.97 - 15,000`). A rational agent never uses `sell_machine` while auctions are available.
2. **The observation preview and the settled hammer disagree for bought machines.** See stage 1; `machineBookValueCents` (purchase cost when stamped) is passed instead of `fullConditionValueCents`, and acquisition dates are omitted.
3. **`get_machinery_status.saleQuoteCents` is not the sale quote.** It calls `machineSaleQuoteCents(machine)` without `state.clock` (`machinery.ts:816`) while `sell_machine` passes the clock (`1522`).
4. **A failed listing is invisible and cannot be withdrawn.** The observation filters `status === 'open'` only (`observe-views.ts:1492-1495`), so a `not_sold` listing disappears; there is no withdraw/cancel tool, and `closeMachineAuctionListings` only fires when the machine leaves the fleet (`machinery-auction.ts:522-541`; `machinery.ts:1584`). The listing keeps occupying an auction slot and the machine cannot be listed again (`ALREADY_LISTED`, `machinery-auction.ts:64-77`).
5. **`sell_machine` does not check delivery or repair state.** Probe P2 repaired `utility_tractor_75` (which set `outOfService: true` with a future `readyTick`) and immediately sold it in the same session with `OK`.
6. **No buyer standing or receivable leg.** This is documented standing-neutral design, but it means the only settlement accounts are cash and equipment disposal gain/loss - worth stating because the prompt asks about buyer standing.

## Fixes

- Introduce one machine sale quote used by direct sale, auction settlement and every preview, or publish an explicit channel spread constant with a reason (dealer wholesale vs auction retail).
- Build the observation auction preview and `get_machinery_status.saleQuoteCents` from the same input builder as `get_auction_quote` (`quotes.ts:558-574`).
- Add `withdraw_machine_auction` and include `open`, `relisted` and `not_sold` listings in the observation auctions slice with the correct enabling tool per status.
- Refuse `sell_machine` while `outOfService` with a future `readyTick`, or state that sale during repair is allowed and settle the shop job.
- If equipment standing is intended, add a dealer counterparty and a standing delta; otherwise record standing-neutral in the tool result.

## Evidence

| Claim | Evidence |
|---|---|
| Caller price rejected | runtime-probed P2 (`ignoredArgs: ["salePriceCents"]`); source-verified `dispatcher.ts:157-184` |
| Auction > NAV | runtime-probed P1: NAV +552,744 from one auction; source-verified `machinery-auction.ts:213-229` |
| Preview mismatch | source-verified: `observe-views.ts:1507-1518` |
| Status quote mismatch | source-verified: `machinery.ts:816` vs `1522` |
| No withdraw / hidden not_sold | source-verified: `observe-views.ts:1492-1495`; `machinery-auction.ts:522-541` |
| Sale during repair | runtime-probed P2 |

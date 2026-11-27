# Stage 6 — Auction tools

**Question.** Are listing, bidding/settling and relist all exposed; is caller price rejected? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `auctionToolEntries` (`machinery-auction.ts:24`) declares `list_machine_auction` (`:28`), `settle_machine_auction` (`:114`) and `relist_machine_auction` (`:369`); it is spread into `machineryToolEntries` at `registry/machinery.ts:1627`, which is registered at `registry.ts:181`. No missing route — earlier "only direct sale registered" suspicion is stale.
- `[SV]` Listing accepts an optional caller `reservePriceCents` as a *gate*, not a price (`:75-91`); the hammer comes from `auctionRealisedGrossCents`. `settle` accepts only `listingId` aliases (`:120-122`). Quotes tool echoes `ignoredArgs:['bookCents','condition']` (`quotes.ts:496-524`).
- `[SV]` `MACHINE_IN_USE`, leased and lien guards precede listing and settlement (`machinery-auction.ts:43-52,157-178`).

No exposure defect.

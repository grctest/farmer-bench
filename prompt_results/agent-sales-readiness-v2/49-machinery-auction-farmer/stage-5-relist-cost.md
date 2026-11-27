# Stage 5 — Relist cost

**Question.** Is `AUCTION_RELIST_COST_CENTS` charged on failure and is relist reachable? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `AUCTION_RELIST_COST_CENTS = 7_500` (`machinery.ts:1435`). On reserve failure, `machinery-auction.ts:222-246` checks cash and posts a balanced `contractor_expense` debit / `cash` credit; the fee is stored once on the listing (`:247-269`).
- `[SV]` `relist_machine_auction` (`machinery-auction.ts:369-395+`) accepts only `not_sold` listings and posts no additional cash (description `:374`); it is registered through `auctionToolEntries` (`registry/machinery.ts:1627`).
- `[SV]` Fallback schema admits `listingId`/`reservePriceCents` for these tools (`src/farmbench/tools/input-schema-fallbacks.json`).

No defect. This refutes the "fee never charged" suspicion.

# Stage 2 — Auction tools

**Question.** Are bid and settle actions exposed, not just `get_land_auctions`? **Verdict: WORKS (one-step clearing).**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `landAuctionsToolEntries` (`land-auctions.ts:117`) declares `get_land_auctions` (`:121`) and `bid_on_land_auction` (`:234`); both are spread into the registry at `src/farmbench/tools/registry.ts:198`.
- `[SV]` There is no separate `settle_land_auction` tool: `bid_on_land_auction` performs read-window checks (`:262-277`), reserve gate (`:298-344`), `settleLeaseAuction` (`:367-373`) and state/ledger mutation (`:421-463` or `:511-556`) in one invocation. This is sealed-bid clearing by design.
- `[SV]` Fallback schema admits `auctionId` and `bidCents`/`bidCentsPerAcre`/`bid` (`src/farmbench/tools/input-schema-fallbacks.json`, `bid_on_land_auction`).

No missing-route defect; the "only get tool" suspicion is stale.

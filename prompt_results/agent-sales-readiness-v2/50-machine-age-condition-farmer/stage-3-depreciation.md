# Stage 3 — Depreciation

**Question.** Does `AUCTION_AGE_DEPRECIATION_PER_YEAR` reduce realized price at settlement? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (`machinery.ts:1441`); `auctionRealisedGrossCents` applies `ageFactor = max(AUCTION_MIN_AGE_FACTOR, 1 - ageYears*0.04)` at `:1593-1597`, multiplied into the hammer at `:1608-1613`.
- `[SV]` `auctionSettlement` (`:1711-1730`) then nets commission/transport from that hammer; `settle_machine_auction` posts it (`machinery-auction.ts:275-320`).
- `[SV]` The same age feeds `realisticResaleValueCents` (`machinery.ts:486-490`) via `appraisalResaleCents`, so book resale and auction hammer share the depreciation basis.

No defect.

# Stage 3 — Reserve gate

**Question.** Does a failed reserve actually block settlement? **Verdict: REAL BLOCK.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `auctionMeetsReserve` (`machinery.ts:1619-1633`) returns false when `gross < reserve`; `auctionHammerWithReserve` (`:1639-1656`) wraps it. No reserve means unconditional true (`:1626-1628`).
- `[SV]` `settle_machine_auction` calls the wrapper at `machinery-auction.ts:202-218`; on `!reserveMet` it returns without posting proceeds (`:219-273`), records `status:'not_sold'`, `realisedPriceCents` and `relistCostCents`.
- `[SV]` A `NEEDS_RELIST` guard (`:140-145`) prevents re-settling a not_sold listing before relisting.

No defect.

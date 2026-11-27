# Stage 7 — Reserve failure

**Question.** Does a below-reserve bid fail explicitly and avoid state mutation? **Verdict: EXPLICIT; minor timestamp mutation.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `bidCents < reserveCents` returns `AUCTION_BELOW_RESERVE` with `rejectionCode:'BID_BELOW_ENGINE_RESERVE'`, `reserveCents`, `suggestedBidCents` and `ignoredArgs` (`land-auctions.ts:344-359`). `settleLeaseAuction` independently returns `reason:'BELOW_RESERVE'` (`:837-847`).
- `[SV]` Being outbid returns `AUCTION_OUTBID` with `rejectionCode:'BID_OUTBID_BY_NEIGHBOUR'` (`:395-418`).
- `[SV]` On either rejection the tool returns `rejectedState`, which only records `lastAuctionYearIndex`/`lastAuctionDay` (`:336-343`); no lease, parcel, field or cash mutation occurs.

**Finding (LOW).** A failed bid still mutates `landAuctions` timestamps. **Fix:** document or move replay bookkeeping to an explicit `data` field if strict no-mutation-on-failure is required.

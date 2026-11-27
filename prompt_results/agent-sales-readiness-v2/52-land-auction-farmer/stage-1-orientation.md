# Stage 1 — Orientation

**Question.** Does `buildObservation` surface land auctions, reserve guidance and neighbour bids? **Verdict: PARTIAL.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts:791-845` builds `slices.auctions.land` from open `state.landAuctions.lots`, reporting `lotId`, `parcelId`, `kind`, `status`, `openingBidCents`, `reserveCents: lot.reservePriceCents ?? 0`, `bookCents` and `enablingTool:'bid_on_land_auction'`.
- `[SV]` `get_land_auctions` (`land-auctions.ts:121-229`) additionally reports `engineReserveCentsPerAcre` (`:200-202`) computed via `engineReserveCentsPerAcre`.
- `[SV]` No neighbour bids are published in either view; they are computed only inside `settleLeaseAuction` (`land-auctions.ts:361-373` -> `lease-engine.ts:822`).

**Finding (MEDIUM).** An agent cannot inspect competition before submitting a sealed bid. **Fix:** add `neighbourBids`/`topNeighbourBidCentsPerAcre` to `slices.auctions.land` using the same `neighbourAuctionBids` inputs.

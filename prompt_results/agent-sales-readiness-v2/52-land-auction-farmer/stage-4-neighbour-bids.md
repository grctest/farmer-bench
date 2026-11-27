# Stage 4 — Neighbour bids

**Question.** Are neighbour bids deterministic under `--seed 1` and consumed by clearing? **Verdict: DETERMINISTIC but not seed-derived.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts:742-791`) scores each farm neighbour by standing, distance, a `stableUnitInterval(neighbour.id)` hash (`:730-736`), cycle factor and configured increment, then sorts by bid/id.
- `[SV]` Live consumer: `settleLeaseAuction` calls it at `:822-829`; `bid_on_land_auction` passes `state.neighbours` and `definition.neighbour_bid_increment_pct` at `land-auctions.ts:361-373`.
- `[SV]` No seed parameter exists in the helper signature — determinism comes from neighbour identity and state, not the run seed. `lat.md/simulation.md#Determinism` seed-addressing therefore does not apply to these bids.

**Finding (MEDIUM).** "Seeded neighbour bids" is not accurate, and bids are not observable before bidding (stage 1). **Fix:** either derive appetite from the run seed's leased RNG stream (so `--seed 1` has meaning) or explicitly document identity-hash determinism and publish the bids in observation.

# Findings and fixes — land-auction farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — HIGH: soil/cycle reserve not applied to sale lots
`leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:691-713`) is soil/cycle aware and called at `land-auctions.ts:298-304`, but `reserveCents` uses it only for rent/renewal; sale lots take `definition.reserve_price_cents ?? opening_bid_cents` (`:305-307`). **Fix:** apply the engine reserve to sale lots or correct the advertised mechanic.

## F-02 — MEDIUM: neighbour bids are identity-hash deterministic and not observable
`neighbourAuctionBids` (`lease-engine.ts:742-791`, hash at `:730-736`) has no seed input and is computed only at clearing (`land-auctions.ts:361-373`); `slices.auctions.land` (`observe-views.ts:825-845`) omits it. **Fix:** publish bids in observation and either derive appetite from the run seed or document seed independence.

## F-03 — LOW: failed bids still write auction timestamps
`rejectedState` at `land-auctions.ts:336-343` mutates `lastAuctionYearIndex`/`lastAuctionDay` on below-reserve and outbid paths. **Fix:** keep bookkeeping in result data if strict no-mutation is expected.

## Verified working (not findings)
Both auction tools registered; caller price overrides ignored; clearing changes lease/parcel/cash; reserve and outbid failures explicit; neighbour bids consumed by settlement.

## Runtime status
`[RP]` No probe executed; see Verification boundary. All findings `[SV]`.

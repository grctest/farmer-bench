# Stage 3 — Reserve derivation

**Question.** Do soil and commodity cycle determine the reserve? **Verdict: ONLY for rent/renewal; sale lots use catalog figures.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:691-713`) computes `purchasePricePerAcre × capRate × SOIL_RENT_MULTIPLIER[soilClass] × clamp(commodityCycleIndex)`, with a floor of 1. Live caller `engineReserveCentsPerAcre` (`land-auctions.ts:91-113`, invoked `:298-304`).
- `[SV]` `reserveCents` is set to that engine value only when `isRent` (`:305-307`); for a sale lot it is `definition.reserve_price_cents ?? definition.opening_bid_cents`, bypassing soil/cycle entirely.
- `[SV]` The cycle index comes from `commodityCycleIndex(state.market)` (`:295`), so it is live market state, not a caller label.

**Finding (HIGH).** The advertised "reserve from soil and commodity cycle" does not hold for land sale lots. **Fix:** apply `engineReserveCentsPerAcre` to sale lots too (or document that sale lots use a catalog reserve and rename the helper's description).

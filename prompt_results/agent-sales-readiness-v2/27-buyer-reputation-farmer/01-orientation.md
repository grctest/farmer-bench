# Stage 1 — Orientation

Question: does `buildObservation` expose counterparty scores, terms and blacklist status before a
sale?

## What works

- **source-verified** Observation publishes blacklisted buyers and the standing view:
  `blacklistedBuyers` (`src/farmbench/engine/observe-views.ts:1921`, `:2011`) with alert rows for
  each blacklisted buyer (`src/farmbench/engine/observe-alerts.ts:3255`).
- **source-verified** `get_market_standing` returns defaults, blacklisted buyers, counterparty
  standing and direct-channel sales (`src/farmbench/tools/registry/market-channels.ts:437-460`).
- **source-verified** `BuyerStanding` exposes `score`, `band`, `priceMultiplier`,
  `termsMultiplier`, `deliveryMissPenaltyCents`, `blacklisted`, `blacklistCause`, `reputationScore`
  and `deliveryStanding` (`src/farmbench/engine/buyer-standing.ts:90-111`).

## What is missing for an agent

- **source-verified** The observation and tool readouts do not name the *cause* of a score (sale,
  default, delivery miss, violation) beyond `lastReason` on the reputation record; the blacklist
  cause is exposed only through `get_market_standing` indirectly (the list itself).
- **source-verified** There is no forward-looking "next sale price at buyer X" readout; the agent
  must infer the multiplier from the score.

Fix: publish per-buyer `priceMultiplier`/`termsMultiplier` and `blacklistCause` in the standing
readout, with the appeal hint for listed buyers.

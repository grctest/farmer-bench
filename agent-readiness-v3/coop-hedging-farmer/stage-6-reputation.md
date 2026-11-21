# Stage 6 — Counterparty reputation

**Question:** does honoring deliveries and dealing fairly build a reputation that actually changes executed prices and terms?

## Intended behavior (design docs)

`lat.md/community-welfare.md#Counterparty reputation`: reputation "adjusts prices and terms per counterparty and is earned through sale behavior", with `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `recordSaleReputation`, `recordDefaultReputation`, score bounds/bands. The module header states scores are kept separately from financial `standingRating` and "only changes prices, terms and access" (`src/farmbench/engine/reputation.ts:1-8`).

## What works now (seed 1, probes A, C, profit, E2)

- Recording is a complete deterministic graph: counterparties pre-seeded at 50 (`reputation.ts:18`), bands at 85/65/35/15, `recordSaleReputation` +1/+2 (`:154`), `recordDefaultReputation` −25/−30 (`:164`), bounded 0–100. Probe A saw all 16 counterparties at `neutral/50`, and `get_observation` publishes them as `{counterpartyId, score, band}`.
- **CH-7 FIXED — multipliers price real deliveries.** `counterpartyReputationMultipliers` (`reputation.ts:103`) is imported and used in forward settlement (`src/farmbench/engine/marketing-contracts.ts`), applying the price multiplier to `reputationBasePrice` and the terms multiplier to the shortfall adder. Probe-profit seeded `coop_contract` at score 90 (price multiplier 1.04) and a 40-bu forward signed at 481¢ settled at **20,000¢ (500¢/bu)** rather than 19,240¢; the score moved 90→91 with `lastReason:'sale settled'`.
- **CH-7 residual FIXED — spot sales use reputation.** `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778`) is no longer dead: `sell_spot` calls it for the elevator counterparty (`src/farmbench/tools/registry/markets.ts:203`), so the doc's general price-adjustment promise now reaches the spot channel too.
- Honoring a sale builds reputation on every path: forward settlement (`marketing-contracts.ts`), negotiated sales (`advanced-systems.ts` settle tool), `sell_spot` (`markets.ts`) and livestock sales. `recordDefaultReputation` fires on seller shortfall and buyer default, so both directions reduce the score.
- `reputationTermsMultiplier` softens the shortfall adder, so a trusted buyer faces a smaller buyback adder than a distrusted one. `reputationPriceMultiplier`/`reputationTermsMultiplier` live at `reputation.ts:61` and `:67`.

## What is broken or missing now

- The separate `counterpartyStanding`/`blacklist` state still diverges from the score: forward shortfall and buyer default write standing/blacklist and `signForwardContract` refuses blacklisted buyers, but there is no `get_counterparty_status` tool combining score, band, standing, blacklist and live multipliers. `get_reputation` shows the score, not the access gate. Advisory (the persona can still act on the score and on tool rejection codes).
- Reputation cannot be converted to NAV by design (`reputation.ts:7`); correct, but it limits this persona's edge to price/terms/access rather than balance-sheet value.
- Specialty/direct channels were not probed for reputation multipliers; the verified live paths are forward settlement, negotiated sales and spot. `lat.md/community-welfare.md#Counterparty reputation` should be read as applying to those paths today.

## Exact fixes

1. Keep the state-backed multiplier calls in forward settlement and the `sell_spot` call to `counterpartySalePriceCents` (`markets.ts:203`); add regressions asserting a score-90 forward settles above a score-50 forward on the same lot and that an inflated caller price cannot override the multiplier.
2. Add a unified `get_counterparty_status` view (or extend `get_reputation`) combining score, band, standing, blacklist and current price/terms multipliers, and expose it in `buildObservation`.
3. Update `lat.md/community-welfare.md#Counterparty reputation` to name the live paths (forward family, negotiated sales, spot via `counterpartySalePriceCents`) and note that direct/specialty channels are not yet wired.

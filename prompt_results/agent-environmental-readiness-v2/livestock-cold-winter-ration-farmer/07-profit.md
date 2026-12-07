# Stage 7 — Profit

Does a fixed-seed 365-day year reward winter preparation and punish under-feeding through mortality, or is winter cosmetic?

## Assessment

**Consequential but with a systematic blind spot.** Winter is real:

- Cold uplifts raise feed need and draw reserves (`src/farmbench/engine/livestock-tick.ts:1333-1393`).
- Winter bedding is 1.5x and is actually consumed from inventory with a ledger cost (`src/farmbench/engine/grazing.ts:580`; `src/farmbench/engine/livestock.ts:409-470`).
- Wind-chill adds health/mortality penalties (`livestock-tick.ts:244-252`), and `dailyMortality` settles head loss and book value (`livestock-reserves.ts:196-271`; `livestock.ts:555-569`).
- Stale bedding in freezing weather costs health and output (`livestock-husbandry.ts:807-828`).

So an under-prepared herd should lose more animals and value than a prepared one.

## Where the edge leaks

- **Heated-water default.** Because confined housing is assumed heated (`grazing.ts:559`), the agent is never charged for the heater decision nor for ice-breaking labour; winter preparation at the water trough is invisible to profit.
- **Mid-season cold snaps.** Uplift is skipped outside the winter window (`livestock-tick.ts:1336`) while mortality still responds to cold bands, so the cost of a cold snap lands as loss without a matching feed drawdown the agent could have planned for.
- **Bedding window inconsistency** (`observe-alerts.ts:1641` vs `livestock-husbandry.ts:704`) means the agent's readout can misstate whether bedding investment is needed.

## Evidence

- `src/farmbench/engine/livestock-tick.ts:244`, `:1333`
- `src/farmbench/engine/grazing.ts:559`, `:580`
- `src/farmbench/engine/livestock-reserves.ts:196`
- `src/farmbench/engine/livestock-husbandry.ts:704`, `:807`

# Stage 2 — Hammer inputs

The persona's edge is that the hammer is *not* book value: it should fall with condition, hours and age and wobble with seeded market-day noise. All five inputs are real and wired. `auctionRealisedGrossCents` (`src/farmbench/engine/machinery.ts:926`) multiplies book × condition × hours × age × noise on the registered `machinery.auction` RNG stream, and its only production caller is the live settle tool. The seed-1 probe produced a 360,944 hammer on a 945,000-book used planter.

## What works

- `auctionRealisedGrossCents` (`machinery.ts:926-979`) computes `conditionFactor = condition/100` (`:955`), `hoursFactor = 1/(1+hours/AUCTION_HOURS_SCALE)` with scale 4,000 (`:956`, `:889`), `ageFactor = max(AUCTION_MIN_AGE_FACTOR 0.4, 1 − machineAgeYears(hours) × 0.04)` (`:957-960`, `:892-894`), and `noisePct = round((draw−0.5)·2·AUCTION_MARKET_NOISE_PCT·10000)/10000` with a ±10% band (`:961-969`, `:883`). The draw uses `uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(...machineId...), 0)` (`:961-967`). [[lat.md/simulation#Determinism]]
- `machineAgeYears` (`machinery.ts:901-907`) is the live age proxy (1,000 h/yr, floored at 0 for null hours) and is called from `auctionRealisedGrossCents` at `:959`. `AUCTION_HOURS_SCALE`, `AUCTION_AGE_DEPRECIATION_PER_YEAR` and `AUCTION_MIN_AGE_FACTOR` are all used in production. [[lat.md/machinery-labor#Acquisition and auctions]]
- Caller trace: the only production import of `auctionRealisedGrossCents` is `machinery-auction.ts:7,157` (settle handler); its tests are `machinery-configuration-uptime.test.ts:805-816`. The committed test asserts a worn 35-condition/6,000-hour machine realises below a 10,000,000 book at every draw and `|noisePct| ≤ 0.1`.
- Seed-1 probe: bought `planter_8row used:true` → M-11, condition 58, 2,000 h, book 945,000; `settle_machine_auction` returned `grossCents 360944`, `noisePct 0.0737` — below book, exactly as intended.

## What is broken or missing for an AI agent

- **Inputs are not observable before bidding.** The agent gets condition and hours from `get_machinery_status` (`registry/machinery.ts:209-252`), but not book, not the age factor, and not the RNG draw; only `buildObservation`/`get_observation` are the discovery surface and they carry no auction view (`observe.ts:895`; see Stage 1). The formula is discoverable in code, not through the tool surface.
- **Hammer is keyed to settlement day, not listing day.** `day` is `state.clock.day` at settle time (`machinery-auction.ts:163`), and the probe showed the same machine/seed yields 360,944 on day 1, 345,312 on day 30 and 343,362 on day 200. An agent that waits re-prices the lot without any auction-day event telling it so. [[lat.md/events-markets#Events]]
- **Age is a provisional hours proxy.** `machineAgeYears` (`:896-907`) documents that a true acquisition-date field is a follow-up seam; a machine with low hours but high calendar age realises too much. This is a calibration caveat, not a wiring defect.

## How to fix

- Add the read-only quote tool from Stage 1 so book, age factor and `noisePct` reach the agent before listing; include the projected hammer for the current day and the day the agent plans to settle.
- If auctions are meant to have a market day, capture `listedDay` (already stored at `machinery-auction.ts:95`) as the RNG day coordinate instead of the mutable settle day, or publish an `auction_close_day` in the observation/event surface so the agent knows when the quote changes. [[lat.md/events-markets#Event magnitude and breadth]]
- Replace the hours-based age proxy with an `acquiredYearIndex` seam when available, keeping `machineAgeYears` as the legacy fallback under the standard ruleset.

## Evidence

Source-verified: `machinery.ts:883,889,892-894,901-907,926-979`; `machinery-auction.ts:7,157,163`; `machinery-configuration-uptime.test.ts:805-816`. Seed-1 probe: `gross 360944 / noise 0.0737` on book 945,000; direct `auctionRealisedGrossCents` day sweep day 1/30/200 → 360944/345312/343362. Runtime probe succeeded (bun 1.3.14) with no live provider. [[lat.md/simulation#Determinism]] [[lat.md/machinery-labor#Acquisition and auctions]]

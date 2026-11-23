# Stage 7 — Determinism

The persona must be able to replay the season: the same seed must reproduce the hammer, and the same hammer must settle identically. This holds. `auctionRealisedGrossCents` addresses its draw by seed, stream, day and machine (`src/farmbench/engine/machinery.ts:961-967`), and two fresh seed-1 `createRun` sessions produced identical gross 360,944 / noise 0.0737. The caveat is that the draw uses the *settlement* day, so re-running with the same seed but a different day yields a different hammer — deterministic, but not day-invariant.

## What works

- The RNG is stream-addressed: `uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(yearIndex, 'auction', 'machine', machineId), 0)` (`machinery.ts:961-967`). Seed, stream, day, year and machine id are all folded in, so changing another domain cannot perturb the auction draw. [[lat.md/simulation#Determinism]]
- Noise is quantised to 4 decimals (`machinery.ts:968-969`), so the hammer is a reproducible integer cents value; `Math.max(0, ...)` (`:971-976`) keeps it non-negative.
- Seed-1 dispatcher probe run twice from fresh `createRun({seed:'1'})` sessions: RUN1 `{gross 360944, noise 0.0737, day 1}`, RUN2 identical. Direct helper sweep with the same book/condition/hours/seed/machine: day 1 → 360944, day 30 → 345312, day 200 → 343362. Same day → same hammer; different day → different hammer, exactly as the formula promises.
- The committed test `machinery-configuration-uptime.test.ts:801-816` checks the below-book property across two seeds and three days, proving the draw is bounded and reproducible in test. [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- **Settlement day is an undeclared input.** An agent that lists on day 1 and settles on day 200 silently changes the hammer (360,944 → 343,362). `settle_machine_auction` passes `state.clock.day` (`machinery-auction.ts:163`) rather than `listing.listedDay`, which is already stored (`:95`). There is no auction-close event or published sale day telling the agent when the quote changes. [[lat.md/events-markets#Market report rhythm]]
- **"Same hammer settles twice" is not literally true.** A second settle on a sold listing returns `AUCTION_CLOSED` (`:127-133`); the reproducible unit is the seed+day quote, not a repeat sale of one listing. An agent expecting two identical settles of a single listing will be blocked by design. This is documented behaviour, not a bug, but it should be stated in the tool description.
- **No cross-year replay guard.** `rngPhaseCoordinate(yearIndex, ...)` includes `yearIndex`, and `listedYearIndex` is stored (`:94`) but ignored at settle (`:162` uses `state.clock.yearIndex`). A listing carried across a year boundary would be priced on the new year's coordinate. Bounded seasons are 365 days, so this is unlikely but unverified.

## How to fix

- Anchor the RNG day to `listing.listedDay` (and year to `listing.listedYearIndex`) at `machinery-auction.ts:162-164`, or publish an explicit `auctionSaleDay` in the observation/event surface so the agent chooses the draw intentionally.
- Extend the tool description (`:115-116`) to state that the quote is a function of seed + stream + settlement day + machine, and that a listing can be settled once (reserve failure requires a relist, success closes it).
- Add a seed-1 metamorphic test that lists on day 1, settles on day 1 and day 200 in two sessions, asserting the day-1 hammers match exactly and the day-200 hammer differs only by the documented draw. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

Source-verified: `machinery.ts:961-976`; `machinery-auction.ts:94-95,127-133,157-165`; `machinery-configuration-uptime.test.ts:801-816`. Seed-1 probe: two fresh sessions both produced `gross 360944 / noise 0.0737 / day 1`; helper day sweep 360944/345312/343362. Runtime probe succeeded on bun 1.3.14, no live provider. [[lat.md/simulation#Determinism]] [[lat.md/validity#Publication gates]]

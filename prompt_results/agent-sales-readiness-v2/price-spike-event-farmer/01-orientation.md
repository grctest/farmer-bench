# Stage 1 — Orientation

**Question:** does an observation tool expose active events and the current
evening close before any sale?

## What the source shows

- `src/farmbench/tools/registry/events.ts#eventsToolEntries` registers the event
  reads (active events and their effects); `src/farmbench/engine/events.ts` owns
  the event state.
- `src/farmbench/engine/market-system.ts#marketEventReadout` projects every
  market event with `active`, `startTick`, `startDay`, `endDay`, `daysRemaining`
  and the event window, sorted deterministically; it is consumed by the market
  board and observation.
- `get_market_prices` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`)
  returns the market state including `pricesCents` and `lastClose`.
- `src/farmbench/engine/observe.ts#buildObservation` carries alerts and the
  market slice each round.

## Verdict

**Works.** The agent can see both the active spike window and the current close
before selling. No gap.

## Evidence

Source-verified: `registry/events.ts#eventsToolEntries`,
`engine/market-system.ts#marketEventReadout`,
`registry/observe.ts#observeToolEntries`.

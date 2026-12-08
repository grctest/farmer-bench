# Price-spike-event farmer audit

Entity: an AI agent playing a full 365-day FarmBench season whose only edge is
selling into a seeded `price_spike` event that bumps the evening close.

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional** (headline unchanged; two High findings were
corrected to Medium after re-verification).

## Enhancement pass

Re-verified every finding against current source (no runtime probe; seed 42 setup kept as
historical context). Counts: **confirmed 3 / corrected 2 / invalidated 0 / new 0**. `F04-1` and
`F04-2` were corrected: the spike overlay persists in `pricesCents` until the next evening
recompute, so M/A/E sale outlets can realize an armed morning spike in the afternoon, and the
quote does not revert at event expiry. Details and line evidence in `findings-and-fixes.md`.

- Technical result: `price_spike` is a real catalog event, `createEventSystem`
  rolls it and `arm_disaster_campaign` can stage it deterministically, and
  `createMarketSystem` applies a real multiplier to the quote that `sell_spot`
  reads. The multiplier is bounded and non-cosmetic (~1.32× for a catalog
  spike).
- Economic result: poor capture via `sell_spot`. The catalog duration is **one
  tick**, the overlay lives only in `pricesCents` (never `basePricesCents`), and
  `sell_spot` is evening-only, so an armed morning spike expires before an
  evening spot sale. Enhancement-pass correction: the overlay lingers in
  `pricesCents` until the next evening recompute, so `M/A/E` outlets (e.g.
  `sell_direct`) can still realize an armed spike in the afternoon - partially
  reachable, not dead. See `findings-and-fixes.md` `F04-1`/`F04-2`.

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-event-rolling.md](stage-2-event-rolling.md)
- [stage-3-event-magnitude.md](stage-3-event-magnitude.md)
- [stage-4-close-update.md](stage-4-close-update.md)
- [stage-5-market-wiring.md](stage-5-market-wiring.md)
- [stage-6-sale-decision.md](stage-6-sale-decision.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs consulted

`lat.md/events-markets.md#Events`, `lat.md/marketing-channels.md`,
`lat.md/weather.md`, `README.md`.

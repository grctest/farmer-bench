# Price-spike-event farmer audit

Entity: an AI agent playing a full 365-day FarmBench season whose only edge is
selling into a seeded `price_spike` event that bumps the evening close.

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- Technical result: `price_spike` is a real catalog event, `createEventSystem`
  rolls it and `arm_disaster_campaign` can stage it deterministically, and
  `createMarketSystem` applies a real multiplier to the quote that `sell_spot`
  reads. The multiplier is bounded and non-cosmetic (~1.32× for a catalog
  spike).
- Economic result: poor capture. The catalog duration is **one tick**, the
  overlay lives only in `pricesCents` (never `basePricesCents`), and `sell_spot`
  is evening-only. An armed spike lands in the morning and expires before the
  agent can sell; most randomly-triggered spikes fall in non-evening phases and
  are likewise uncapturable. The event is real but largely unreachable as a
  realized sale.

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

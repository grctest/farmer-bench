# Report-day-announcement farmer audit

Entity: an AI agent playing a full 365-day FarmBench season whose only edge is
trading the four fixed market-report days (bounded seeded price steps).

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- Technical result: the four reports are published, the bounded step is
  seeded and deterministic, `enableMarketRhythm` is a reachable tool action
  *and* is stamped automatically by `createSession`, and `advanceMarketRhythmNight`
  has a live Night caller in `createFinanceSystem`.
- Economic result: weak. The report step is written into `pricesCents` only.
  The next evening close recomputes from `basePricesCents` and discards it, so
  the "announcement effect" does not persist in the price path. It is a
  one-night overlay, not a tradable, persistent announcement.

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-rhythm-enabling.md](stage-2-rhythm-enabling.md)
- [stage-3-report-schedule.md](stage-3-report-schedule.md)
- [stage-4-bounded-step.md](stage-4-bounded-step.md)
- [stage-5-nightly-advance.md](stage-5-nightly-advance.md)
- [stage-6-finance-path.md](stage-6-finance-path.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs consulted

`lat.md/events-markets.md`, `lat.md/information-programs.md`,
`lat.md/marketing-channels.md`, `README.md`.

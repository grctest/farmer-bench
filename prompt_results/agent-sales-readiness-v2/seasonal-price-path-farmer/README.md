# Seasonal-price-path farmer audit

Entity: an AI agent playing a full 365-day FarmBench season whose only edge is
timing sales against the seeded, mean-reverting seasonal price path
(pre-harvest premium / harvest discount pulses).

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**
(the harness was not run, per the shared brief).

## Overall verdict

**Partially functional.**

- Technical result: the price path is deterministic and mean-reverting, the
  seasonal pulse is applied to the quoted close, `get_market_prices` exposes
  the path, and `sell_spot` settles real cash at the engine quote while
  rejecting caller prices. The core sale/settlement loop works.
- Economic result: the calibration *provenance* of the path is incomplete.
  Base prices come from the crop catalog, but the seasonal peak days, the
  pulse amplitudes/widths, and the daily volatility / mean-reversion are
  code literals with no catalog or source-register backing, so the "calibrated"
  price path is only partly auditable.

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md)
- [stage-3-seasonal-factor.md](stage-3-seasonal-factor.md)
- [stage-4-price-profile-state.md](stage-4-price-profile-state.md)
- [stage-5-market-system-wiring.md](stage-5-market-system-wiring.md)
- [stage-6-timing-decision.md](stage-6-timing-decision.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs consulted

`lat.md/events-markets.md#Markets and prices`, `lat.md/marketing-channels.md`,
`lat.md/validity.md`, `lat.md/catalog-domains.md`, `README.md`.

## Enhancement pass

Verdict re-derived from current source: **Partially functional -> Partially functional**
(unchanged; all four original findings reproduced).

Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new (Medium 1).
Runtime behaviour was **not re-probed**; every claim remains source-verified.

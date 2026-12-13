# Contractor-only capacity-guard farmer

Source-only audit of the zero-owned-machinery path: can a farm get a season of
field work done purely through contractor booking, and do quoting, capacity,
cancellation, reputation and settlement form a usable alternate path?

Fixed setup described by the prompt: seed 1, single shipped ruleset
(`realism_v1`), 365-day horizon, agent owns no machinery. **Runtime: not
re-probed.** Per the overnight re-run rules no app, dispatcher probe or live
model provider was run, so seed-dependent pool draws and season profitability
are formula-derived at best and are not claimed as measured.

## Verdict: Partially functional

Contractor booking is a real, seeded, capacity-bounded market for nine
services, and immediate hire performs real harvest/spray/till/tile settlement.
But a zero-owned-machine farm cannot complete a contractor *planting* through
the scheduler path, immediate spray bypasses the label gates, and the pool
drawdown is not persisted for immediate hires. Full details and severities are
in [findings-and-fixes.md](findings-and-fixes.md).

## Technical vs economic result

- **Technical:** quoting (`contractorWeekQuote`), booking (`bookContractor`),
  cancellation (25% forfeiture, -3 standing) and Night settlement are
  implemented and wired. Scheduler capacity remains owned-fleet/people only;
  contractor crew-days are a parallel capacity path, not a scheduler slot.
- **Economic:** rates rise with the booked share up to 2.5x base. Whether a
  fixed-seed contractor-only season clears its quotes is **not re-probed**; no
  profitability claim is made.

## Documents

- [stage-market-and-booking.md](stage-market-and-booking.md) - pool, quote,
  rate curve and booking-window mechanics.
- [stage-capacity.md](stage-capacity.md) - scheduler capacity vs contractor
  crew-days; truck-slot bounds.
- [stage-cancellation-reputation.md](stage-cancellation-reputation.md) -
  forfeiture paths and reputation effects.
- [stage-work-order-settlement.md](stage-work-order-settlement.md) - Night
  settlement, immediate effects and dead ends.
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact
  fixes and regression scenarios.
- [verification.md](verification.md) - what was checked from source, what could
  not be checked, and the classification rules used.

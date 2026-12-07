# Contractor-only capacity-guard farmer

Audit of the zero-owned-machinery path: can a farm get field work done purely
through contractor booking, and do capacity, quoting, reputation, cancellation
and settlement form a usable alternate path?

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe was
authorized for this audit; all conclusions are source-verified or
committed-artifact based).

## Verdict: Partially functional

Contractor booking is a real, priced, capacity-bounded alternate path for the
services it covers (`combine_harvest`, `spraying`, `till`, `tiling` with real
field effects; `plant`/`drill` via a booked window plus `plant_field`;
`baling`/`hauling`/`trucking` recorded-only). Cancellation charges the 25%
forfeiture once and frees capacity; reputation moves. However the capacity
view does not reflect contractor crew-days, immediate hires do not persist a
drawdown, and several field operations have no contractor service at all.

## Technical vs economic result

- **Technical:** booking, quoting, cancellation, reputation and Night
  settlement are implemented and wired. Scheduler capacity is owned-fleet
  only. Immediate hires bypass the scheduler and execute field effects
  inline.
- **Economic:** contractor rates are state-derived and rise as the pool
  empties. Whether a fixed-seed season is profitable is **not re-probed**;
  no profitability claim is made here.

## Documents

- [stage-market-and-booking.md](stage-market-and-booking.md)
- [stage-capacity.md](stage-capacity.md)
- [stage-cancellation-reputation.md](stage-cancellation-reputation.md)
- [stage-work-order-settlement.md](stage-work-order-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

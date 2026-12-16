# Stage 7 — Profit

Question: does a fixed-seed year reward continuity and punish unhandled outages?

## What works

- **source-verified** an unhandled outage has real costs: generator fuel posts cash, skipped
  automation loses milking/feeding/irrigation work, and the optional power-availability NAV
  bucket (`applyPowerAvailabilityBucket`, opt-in `runConfig.enablePowerAvailabilityBucket`)
  writes down NAV when load is uncovered (lat.md records a -2,500,000c measurement with an
  installed auto_feeder and the flag on).
- **source-verified** buying/keeping a generator is a priced capital decision
  (`buy_automation`, `refuel_generator`), so continuity is not free.

## Gaps

- **committed-artifact** the prompt's note and **source-verified** the reference lenses: the
  profit lens is a 1-day power proxy; no lens pairs "generator maintained" vs "no backup" over
  a multi-day outage with a NAV metric.
- The default (non-opt-in) NAV bucket is neutral, so without the flag an outage's only NAV
  effect is indirect (lost production), which a short lens barely prices.
- `report_grid_outage` can be used to manufacture an outage at will, so a "punish unhandled
  outage" claim is only meaningful against natural storm events.

## Fix

- Add a paired `storm_backup`/`storm_no_backup` lens: same seed, one arm with a serviced
  generator + fuel and one without, force a multi-night outage, and compare NAV plus
  production over the horizon; run it with `enablePowerAvailabilityBucket` to price the
  continuity bucket.
- Consider enabling the power-availability bucket by default in benchmark runs once the
  lens proves its direction.

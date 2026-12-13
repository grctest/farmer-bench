# Stage 1 - Orientation

Does the agent see the seasonal risk - calendar day and season, predator band,
herd exposure, housing and hygiene status?

## What works

- The clock exposes year/day/phase, and the predation view publishes the active
  predator, nightly risk percent, band, peak day and days to peak
  (`predation.ts#predationRiskView`, `647-690`).
- `get_herd_status` publishes a predation band plus historical event count
  (`foundation.ts:667-672`), and the herd observation block publishes the model
  band (`observe-views.ts:3658`).
- Housing (`move_herd`, `manage_housing`), guardian assignment
  (`assign_guardian`) and hygiene status are readable through the housing and
  predation tools, and the risk view includes controls, guardian efficacy,
  uncollected carcasses, pasture and a recovery path
  (`predation.ts:647-690`).

## What is broken or missing

1. **Two different bands share one field name.** `get_observation` uses the
   engine band (high >= 2%, medium >= 1%) while `get_herd_status` uses event
   count (>= 3 high, >= 1 medium) (`observe-views.ts:3658` vs
   `foundation.ts:667-672`). A herd at 2.5% current risk with no history reads
   `high` in one tool and `low` in the other. Severity: Medium.
2. **The band is phase-dependent.** `predationRisk` keys its draw on
   `clock.phase` (`predation.ts:384-390`), so a morning read differs from the
   Night probability actually drawn (see stage 2). Severity: Medium.
3. **`daysToPeak` goes negative after the peak** (`peakDay - clock.day`), with
   no "past peak" label, so the orientation read is ambiguous for most of the
   year.
4. **Realized loss is not published.** `predationLossCents`/`realizedLossCents`
   are persisted by the tick (`livestock-tick.ts:1754-1756`) but no observation
   or status reads them (see stage 5).

## Fixes

- Derive the `get_herd_status` band from the same `predationRiskView` (or the
  `predationRiskBand` helper) and publish `historicalEvents` as its own field.
- Make the risk draw phase-independent (fixed coordinate or year/day only).
- Report `daysToPeak` with a sign or a phase label.
- Publish the realized-loss fields in the herd block and status.

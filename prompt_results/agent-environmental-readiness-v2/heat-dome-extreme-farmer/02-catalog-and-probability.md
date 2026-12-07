# Stage 2 — Catalog and probability

Is the heat dome catalogued with magnitude bands, and does a seeded regime draw
it with the stated annual probability?

## What works

- `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:315`) has a
  `heat_dome` entry with `returnIntervalYears: {min: 6, max: 6}`, severity bands
  `cornPollinationLossPerDay: [0.05, 0.1]` and `livestockHeatMortality:
  [0.015, 0.015]`, a source string, a `liveTrigger` of kind `hot-day-streak` and
  `aspirational: true`.
- `extremeAnnualProbability('heat_dome')` returns `1/6`, and the catalog event
  (`src/farmbench/catalog/data/events/events.json`, summarised in
  `lat.md/weather.md#Seed and rate authority`) also lists heat dome at `0.1667`
  (1-in-6). The two probability authorities agree.
- `DEFAULT_ENABLED_EXTREME_PACK` (`calibrated-weather.ts:447`) includes every
  calibrated extreme, so the dome is live by default; `extremeEnabled` is a
  plain pack-membership check.
- `EVENT_MAGNITUDES.heat_dome` (`src/farmbench/engine/events-breadth.ts:20`) is
  `{ low: 0.7, high: 1.3 }`, a defined magnitude band within the 1.5 ceiling.

## What is broken or missing for an AI agent

- **The magnitude band is only used for disclosure.** `eventMagnitude` feeds
  `summarizeEventBreadth` and market/price helpers, but the dome's agronomic
  effect reads a fixed `impactBandMidpoint` (`agronomy.ts:1570`), not the
  per-event magnitude. So a high-severity dome and a low-severity dome inflict
  the same flowering loss.
- **Probability ignores the shock-frequency multiplier.** In
  `createEventSystem` (`events.ts:768-773`) every catalog event's probability is
  scaled by `shockFrequencyMultiplier`, but `heat_dome` is special-cased to
  `extremeAnnualProbability('heat_dome')` with no multiplier, so a
  shock-heavy scenario cannot raise dome frequency even though it raises every
  other hazard.
- **The catalog and the calibrated table can drift.** Two independent
  `1/6` values (JSON `annual_probability` and `returnIntervalYears`) must be kept
  in sync by hand; nothing asserts they match.

## Fix

1. Thread the event's `rawSeverity`/`eventMagnitude('heat_dome', …)` into
   `impactBandMidpoint` at creation (`events.ts:843-855`) so severity actually
   differentiates impact (see H-06).
2. Apply `shockFrequencyMultiplier` to the dome arm draw, or document the
   intentional exemption in `weather.md`.
3. Add a `lat check`-style invariant test asserting
   `events.json.heat_dome.annual_probability === extremeAnnualProbability('heat_dome')`.

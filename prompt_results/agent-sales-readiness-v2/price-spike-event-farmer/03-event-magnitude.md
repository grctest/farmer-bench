# Stage 3 — Event magnitude

**Question:** does `EVENT_MAGNITUDE_CEILING` bound a real bump, or cap it to a
cosmetic value?

## What the source shows

- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDE_CEILING` is `1.5`, and
  `#eventMagnitude` clamps to it. `EVENT_MAGNITUDES.price_spike` is
  `{ low: 0.45, high: 1.15 }`; without a raw severity the magnitude is their
  midpoint `0.8`.
- `src/farmbench/engine/events.ts#eventSeverityMagnitude` maps a persisted
  event's severity (low → `EVENT_SEVERITY_MAGNITUDE.low`, 0.3) times the compound
  factor, capped at 1.
- In `src/farmbench/engine/market-system.ts#createMarketSystem`:
  `rawMagnitude = eventMagnitude('price_spike','low') * severityMagnitude`
  = 0.8 × 0.3 = 0.24, and
  `spikeMultiplier = round((1 + min(1.5 - 1, rawMagnitude)) * 1000) / 1000`
  = 1.24 for a plain low-severity spike. A compound campaign can raise severity
  and therefore the multiplier, still capped at 1.5.

## Verdict

**Works.** A ~+24% bump is economically meaningful (far from cosmetic), and the
ceiling is a real bound, not the applied value. The multiplier is farm-wide
rather than crop-specific (F1).

## Evidence

Source-verified: `engine/events-breadth.ts#EVENT_MAGNITUDES`, `#eventMagnitude`,
`#EVENT_MAGNITUDE_CEILING`; `engine/events.ts#eventSeverityMagnitude`;
`engine/market-system.ts#createMarketSystem`.

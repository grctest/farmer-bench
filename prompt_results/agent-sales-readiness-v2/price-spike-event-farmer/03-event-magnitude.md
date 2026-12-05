# 03 · Event magnitude — does `EVENT_MAGNITUDE_CEILING` bound a real bump or cap it cosmetic?

**Verdict: PASS — real ×1.32 bump at catalog parameters; ceiling not binding** `[source-verified]`

## Arithmetic (all values read in source)

1. Band midpoint: `EVENT_MAGNITUDES.price_spike = {low: 0.45, high: 1.15}`
   (`engine/events-breadth.ts:28`); `eventMagnitude('price_spike','low')` with no
   raw severity = midpoint **0.8**, clamped to ceiling 1.5 (`:56-77`).
2. Severity factor: `EVENT_SEVERITY_MAGNITUDE.low = 0.4`
   (`engine/events.ts:438-456`); `eventSeverityMagnitude` =
   `min(1, 0.4 × max(1, compoundFactor))` — 0.4 absent compounding.
3. Raw magnitude: `0.8 × 0.4 = 0.32` (`engine/market-system.ts:355-356`).
4. Multiplier: `1 + min(max(0, EVENT_MAGNITUDE_CEILING − 1), raw)`
   = `1 + min(0.5, 0.32)` = **×1.32** (`market-system.ts:357-366`).

## Ceiling reachability

- `EVENT_MAGNITUDE_CEILING = 1.5` (`events-breadth.ts:77`) caps the *bump headroom*
  at +0.5. A catalog spike reaches only +0.32 — the ceiling does not bind.
- The ceiling binds only under compounding: compoundFactor ≥ ~1.9 lifts
  severity factor to ~0.76 (raw 0.61 → capped 0.5 → ×1.5), or a campaign-armed
  spike with rawSeverity high: `eventMagnitude` with rawSeverity→1 gives 1.15,
  ×1.0 (high severity) = 1.15 → capped ×1.5. So the bound is a real guardrail
  for armed/compound cases, cosmetic neither way for the plain catalog roll.
- Lat contract matches: magnitude clamped to the 1.5 ceiling, midpoint rule
  (`lat.md/events-markets.md:47`) `[historical]`.

## Where the magnitude does NOT go

The same `eventMagnitude 0.8` is what `summarizeEventBreadth` publishes
(stage 01) — observation readers see 0.8, settlement applies 1.32. Neither is
wrong, but nothing connects them in payloads (F-06).

# Stage 3 — Per-field intensity

Does each field receive its own intensity from its position in the swath and
its exposure multiplier?

## What works

- `hailDamageForField` (`weather.ts:1564`) returns
  `clamp01(regionalIntensity * swathIntensity * hailRiskMultiplier)`, so with
  in-swath fields the per-field result differs by swath position and by the
  microclimate multiplier.
- Agronomy applies the microclimate `hailRiskMultiplier` when calling it
  (`agronomy.ts:1710-1716`).
- The swath core strength is seeded per day (`core` salt 2) and band strength
  falls off linearly from the centre (`weather.ts:1555-1559`).

## What is broken or missing for an AI agent

- **A 0.3 background floor hits every field.** `HAIL_BACKGROUND_INTENSITY_SHARE`
  is 0.3 (`agronomy.ts:250`), and `agronomy.ts:1717-1722` applies
  `min(1, regionalIntensity * 0.3)` to any field where the swath missed but hail
  is active. So out-of-swath fields still take 30% of the regional hail damage,
  which directly contradicts "fields outside the band stay undamaged"
  (`weather.ts:1515-1516`) and flattens per-field differentiation.
- **The exposure multiplier is agent-controlled for free.** `set_field_microclimate`
  (`quotes.ts:982-1054`) sets `hailRiskMultiplier` (bounded 0–3) and `locationM`
  at no cash cost. Setting the multiplier to 0 makes `hailDamageForField`
  return 0 for that field, removing both yield loss and the kill-threshold hit.
- **Microclimate can also move the swath.** A caller-supplied `locationM`
  replaces the id centroid in `hailSwathIntensity` (`weather.ts:1538`), so a
  free tool call can reposition a field out of the band.

## Fix

1. Remove the background share (or make it a small, explicitly documented
   regional base that still lets swath position dominate).
2. Price `set_field_microclimate` (or cap `hailRiskMultiplier` near 1) and
   require a real survey action; a free zeroing of hail risk is an exploit.
3. Keep `locationM` fixed to the surveyed centroid unless a paid, bounded
   survey changes it.

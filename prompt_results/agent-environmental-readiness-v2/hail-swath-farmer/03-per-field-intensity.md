# 03 — Per-field intensity

Stage 3: does each field receive its own intensity based on position in the swath and its exposure multiplier?

## Mechanism (source-verified)

`src/farmbench/engine/agronomy.ts#createAgronomySystem` (hail block ~1804–1850) runs per
field on an active `hail` event:

1. `hailSeverity = activeEventSeverity(state.events, 'hail', ticks)` → regional
   intensity from `HAIL_EVENT_INTENSITY` (`crop-zones.ts:1857`):
   `low 0.45`, `medium 0.7`, `high 1`.
2. `swathIntensity01 = hailSwathIntensity({seed, day, fieldId, windDirectionDeg, locationM})`.
3. In-band:
   `hailFieldIntensity = hailDamageForField({regionalIntensity, swathIntensity, hailRiskMultiplier})`
   = `regional × swath × hailRiskMultiplier` (clamped 0..1).
4. Out-of-band: `min(1, regionalIntensity × HAIL_BACKGROUND_INTENSITY_SHARE)` with
   `HAIL_BACKGROUND_INTENSITY_SHARE = 0.3` (`crop-kill-gates.ts:22`).
5. `hailIntensityByField.set(field.id, hailFieldIntensity)`; the same value is
   handed to zoned stands (`agronomy.ts:2148`).

## What works (runtime-probed, P4)

Day 120 with a `medium` hail event (regional 0.7), two corn stands at `emergence`:

```
F-001 swath 0.4879 -> hailFieldIntensity 0.3415 -> hailDamagePct 29.03%
F-002 swath 0.0000 -> background 0.21         -> hailDamagePct 17.85%
```

Per-field intensity is genuinely positional: the in-band field takes about 1.63×
the damage of the unhit field, and the difference flows from its centroid.
`hailRiskMultiplier` is resolved by `fieldWeatherProfileForField` and multiplies
the in-band value (default 1).

## What is broken or missing

1. **The 0.3 background floor erases the "was I struck?" signal (F-01).** The
   out-of-swath field still takes `0.7 × 0.3 = 0.21` intensity and reports
   **17.85% hail damage** in `get_field_status` and in the `crop:hail` alert.
   The prompt asks that the swath decide "which fields are struck"; here every
   field is struck, just less. It is also a floor the calibration docs call
   provisional. `runtime-probed` P4.
2. **Zones inside a field share the field value (F-08).** `agronomy.ts:2148`
   reads `hailIntensityByField.get(field.id)` and passes it into
   `advanceAllZones`; a zone at the edge of a 600 m band cannot be spared while
   another zone is hit, even though the grid path has per-cell geometry.
3. **Per-field exposure is free to change (F-05).** `set_field_microclimate`
   (`quotes.ts:1042`) accepts an arbitrary `locationM` within ±5,000 m and a
   `hailRiskMultiplier` from 0 to 3, with no charge (`runtime-probed` in the
   sibling audit; `source-verified` here). An agent can zero its hail exposure.
4. **Only medium severity is reachable for a seeded event (F-09).**
   `events.ts#createEventSystem` stamps `severity: definition.severity` from
   `events.json` = `medium`. With regional 0.7, the max in-band intensity is 0.7
   (at `swath = 1.0`, multiplier 1), so a field needs `swath ≥ 0.857` to clear the
   0.6 kill gate. `high` (1.0) only comes from compound-campaign steps.
5. **`get_field_microclimate` does not show the computed intensity.** The agent
   can read `hailRiskMultiplier` and `locationM`, but no tool publishes the
   current swath intensity per field; the only per-field tells are the
   post-event `hailDamagePct` and the `crop:hail` alert after damage.

## Score for the stage

**Partial.** Per-field intensity exists and differs by field, but the background
floor, the zone collapse and the free relocation knob blunt the discrimination.

## Fixes

- Drop the background branch (or make `HAIL_BACKGROUND_INTENSITY_SHARE` 0) so an
  out-of-swath field gets `0` and reports no hail damage (F-01). Re-pin
  `tests/unit/engine/enh-weather-calibration.test.ts`'s edge/share invariants.
- Compute zone-level swath intensity from the zone centroid (or from the grid
  path) rather than copying the field value (F-08).
- Charge for / reject `locationM` changes and bound `hailRiskMultiplier` to ≥ a
  floor (F-05).
- Roll `severity` (or use `eventMagnitude`) so a high-severity hail event is
  reachable outside a compound campaign (F-09).
- Publish per-field current `hailIntensity`/`hailDamagePct` in
  `get_field_microclimate` (F-04).

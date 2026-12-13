# Stage 3 - Per-field intensity

Question: does each field receive its own intensity based on position in the swath and its exposure multiplier?

## Path

In `agronomy.ts#createAgronomySystem`:

```
swathIntensity01 = hailActive ? hailSwathIntensity({seed, day, fieldId, windDirectionDeg, locationM}) : 0
regionalIntensity = HAIL_EVENT_INTENSITY[severity] ?? 1
fieldIntensity = swathIntensity01 > 0
  ? hailDamageForField({regionalIntensity, swathIntensity, hailRiskMultiplier})
  : hailActive && severity !== undefined
    ? min(1, regionalIntensity * HAIL_BACKGROUND_INTENSITY_SHARE)   // 0.3
    : 0
```

`hailDamageForField` = `clamp(regional * swath * multiplier, 0, 1)`.

Per-field differentiation exists: each field has its own location, its own swath intensity, and its own `hailRiskMultiplier` (from `field.microclimate`, default 1). A field in the band core with multiplier 3 saturates at 1; a field at the band edge with multiplier 1 gets `regional * 0.3`.

## Problem 1 - background floor equals the band edge (HS-02)

The weakest in-band swath value is 0.3 (`bandStrength -> 0`, `core -> 0`). The out-of-band background is `regional * 0.3`, and the in-band edge with default multiplier is `regional * 0.3 * 1`. They are exactly equal. So a field kilometres outside the swath is priced like a field at the swath boundary, and the "which fields are struck" distinction is only real inside the band core.

The engine's own comment (`crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE`) documents this as a deliberate calibration constant and pins `share < HAIL_KILL_THRESHOLD`, so background hail cannot kill a young stand. It is nonetheless a per-field-differentiation defect for this lens: the damage factor applies to quality (`hailDamageFactor(0.21, 'emergence') = 0.82` at medium severity), so all fields lose quality on every hail day.

The asymmetry is also documented: the background branch does not apply `hailRiskMultiplier` while the in-band branch does, so a sheltered field just inside the band can price below a field outside it.

## Problem 2 - the exposure multiplier is a free dial (HS-03)

`tools/registry/quotes.ts#setFieldMicroclimate` writes `hailRiskMultiplier` (0..3) and `locationM` (+/-5,000 m) directly into `field.microclimate`:

- no ledger posting, no fee, no owner hours, no history entry;
- the description says "priced from the engine profile helper", but nothing is priced;
- the same write also moves frost pocket, elevation and drydown.

Given the band is 600 m wide with a +/-3,000 m perpendicular offset and a +/-10,000 m along-track offset, moving a field by up to 5,000 m can move it fully out of or into the swath. The per-field multiplier and geometry are then the agent's choice, not the world's.

## Stage verdict

Per-field intensity: implemented. Honest per-field differentiation: weakened by the background floor and bypassable through the free microclimate dial.

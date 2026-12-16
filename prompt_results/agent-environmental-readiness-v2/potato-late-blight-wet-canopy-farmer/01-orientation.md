# Stage 1 — Orientation

Question: does the field readout expose wet-canopy days, prior-potato history and blight pressure before treatment decisions?

## What works

- **source-verified** the agronomy Night pass persists `field.cropQuality = fieldCropQuality('potato', blightPressure)` for potato stands, and `get_field_status` projects crop quality and the stand's stage.
- **source-verified** prior potato seasons are read from the persisted four-season `field.fieldHistory` when computing pressure.
- **source-verified** pest alerts (`pestObservationAlerts`) and the crop guide publish potato disease context with an enabling `spray_field` tool.
- **source-verified** the weather slice publishes tMin/tMax/precip, so the agent can see the wet-canopy drivers.

## Gaps

- The numeric blight pressure is stored only inside `cropQuality`; the readout does not show the components (temperature envelope, moisture, canopy, rotation) or a treatment-window recommendation.
- Wet-canopy *days* are not counted anywhere; the pressure uses a single day's precipitation.

## Fix

- `src/farmbench/engine/observe-views.ts`: publish `blightPressure` plus its components and a rolling wet-canopy-day count on the potato field row.

# Stage 1 - Drainage and trafficability orientation

Goal: the agent can see tile capacity, pond depth and whether a field is workable.

Status: **works.**

## What works

- `get_drainage_risk` (`src/farmbench/tools/registry/observability.ts:2451`) is a read-only
  per-field view returning water-filled pore space, ponding, tile condition/blowout,
  effective drainage, waterway condition, blowout probability and waterway sediment loss.
- `get_field_status` spreads the persisted drainage record into each row
  (`observability.ts:636`), so `pondDepthMm`, `tileInstalled`, condition and outlet state are
  visible.
- The farm observation publishes `pondedMm` from `field.drainage.pondDepthMm` alongside the
  tile fields (`src/farmbench/engine/observe-views.ts:2928`-`2938`) and a trafficability reason
  per field (`lat.md/weather.md#Work windows`).
- Trafficability has two explicit gates: frozen ground below 2 °C and a wet threshold of
  0.85 plant-available water fraction or 0.75 WFPS
  (`src/farmbench/engine/soil.ts:402`, `:410`, `:464`-`474`).
- Work windows are exposed through `manage_work_windows` and block spray/harvest with
  `WORK_WINDOW_CLOSED` plus reason codes and an enabling tool (`lat.md/weather.md#Work windows`).

## What is broken or missing

- Pond depth is visible but is not an input to `isTrafficable(soil)`: access is decided from
  soil water/WFPS (and a flood event), not from standing water. `soilTrafficabilityReason`
  (`soil.ts:464`) never reads `field.drainage.pondDepthMm`. A ponded field is normally also
  saturated, so this is a modeling gap rather than a bypass - but the observation can show
  water while the reason says only `trafficable`. See FLO-06.
- `get_drainage_risk` derives blowout probability from the **regional** weather read
  (`observability.ts:2467`-`2474`), while settlement uses the field-local weather
  (`agronomy-field-weather.ts:177`-`181`). The readout can disagree with the risk actually
  rolled. See FLO-07.

## Fix

Pass `pondDepthMm` into the trafficability decision (a positive persisted pond depth is at
least `saturated`) and use `weatherForField` in `getDrainageRisk` so the readout matches the
settlement draw.

Positive regression: a ponded field reports a non-trafficable reason consistent with its pond
depth, and the risk readout matches the seeded roll.

Negative regression: dry fields keep the current reason and all hashes stay unchanged.

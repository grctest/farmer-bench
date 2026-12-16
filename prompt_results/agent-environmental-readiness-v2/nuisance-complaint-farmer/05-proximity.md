# Stage 5 — Proximity

Question: are complaints spatially and causally plausible?

## What works

- **source-verified** `nearestSensitiveNeighbour(state)` returns the closest neighbour inside the drift radius that is a beekeeper, water body, sensitive-crop holder or town; `applyCommunityComplaintEvents` uses it for `drift` and `runoff`.
- **source-verified** spray drift settlement computes exposure from field geometry and the nearest sensitive neighbour, and wildlife alerts can raise a `crop_damage` complaint.
- **source-verified** `WATER_SETBACK_MIN_DISTANCE_M` (30 m) and `waterSetbackGate` give water-related nuisances a distance check.

## Gaps

- **source-verified** for `odour`, `noise`, `trespass` and `crop_damage`, `applyCommunityComplaintEvents` targets `neighbours[0]` - the first in catalog order - rather than the nearest or most plausible neighbour. A trespass complaint can therefore dock a neighbour kilometres away while the adjacent one is untouched.
- Odour/noise have no distance-decay or wind term at all.

## Fix

- `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`: choose the target per kind
  (nearest for odour/noise/runoff, adjacent for trespass, field-adjacent for crop damage) and
  apply a distance decay to the magnitude.

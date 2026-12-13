# Stage 2 - Seeded seasonal pressure

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Stream | Dedicated `wildlife` RNG stream | `uniform(seed, 'wildlife', clock.day, phase, index)` with `phase = rngPhaseCoordinate(yearIndex, 'wildlife', 'field', field.id)` | `src/farmbench/engine/wildlife.ts#wildlifePressure` (204-228); `src/farmbench/core/rng.ts#RNG_STREAMS`, `#rngPhaseCoordinate`, `#uniform` |
| Season | Triangular band around day 210 with spread 150 | `seasonal = max(0, 1 - |day - 210| / 150)`; pressure `= round(raw * seasonal * 100) / 100` | `wildlife.ts` (219-227) |
| Baseline | No out-of-season baseline | Comment and code: no `0.25` baseline; a non-season species is exactly 0 | `wildlife.ts` (224-227) |
| Host gate | Only host crops draw pressure | `profile.crops.includes(cropId)` else 0 | `wildlife.ts` (211-215) |
| Fallow | No crop -> no pressure | `cropId = field.cropStand?.cropId ?? 'fallow'` | `wildlife.ts` (205-206) |
| Reproducible | Fixed seed, day and field -> same draw | Pure function of `(seed, clock, field)` | `wildlife.ts` (204-228) |

## Trace

`wildlifePressure` -> per-species 0..1 map -> consumed by `wildlifeFieldFactor` (settlement), `wildlifeObservation` (noisy scouting), `get_wildlife_status` and `installWildlifeControl`'s fallback decision. The draw is stream-addressed, so replays are bit-identical.

The prompt's identity line describes `0.25 + 0.75 x seasonal`. Current source has no baseline term - the comment at 224-226 says a baseline would keep a non-season species alive. `lat.md/precision-agronomy.md` describes the triangular band. The prompt formula is stale (WLD-deer-02); source is authoritative.

## Findings

None.

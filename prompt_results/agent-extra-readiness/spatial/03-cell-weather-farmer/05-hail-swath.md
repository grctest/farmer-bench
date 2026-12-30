# 05 — Hail swath

Drive `hailSwathForDay`: is the seeded swath a contiguous band that actually reaches physical quality?

## Source contract

`src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` (`:147`):

- Gate: `uniform(seed, 'weather', day, 'grid/${fieldId}/swath', 40) < hailProbability`; otherwise returns `{active:false, peak:0}` (`:161-163`).
- Geometry: `centreU` from a seeded draw plus a field-location placement term (`:170-185`); `halfWidthU = 0.05 + 0.15*u` (`:186`); `peak = 0.35 + 0.65*u` (`:188`). A band contiguous in `columnFraction` (field width), full length across rows.
- Per-cell intensity in `cellDelta`: `min(1, max(0, 1 - |columnFraction - centreU| / halfWidthU) * peak * shelter)` (`:280-288`).
- Live caller: `grid-tick.ts:947` calls `hailSwathForDay(seed, fieldId, day, input.hailActive ? 1 : 0, windDirectionDeg, locationM)`; `input.hailActive = isEventActive(state.events, 'hail', clock.ticks)` (`:1657`).
- Physical debit: `physicalQuality = (1 - 0.5 * delta.hailSwath01) * (1 - damage01)` (`grid-tick.ts:1163`).

## Probe results

`probes/probe-02-seeded-cell-delta.seed1.ts` (`.out`), day 178, probability 1:

| Metric | Value |
|---|---|
| Active | true, centre 0.8043, half-width 0.1631, peak 0.5595 |
| Active columns (row 100) | 65 contiguous columns, 128–192 |
| Peak column | 160, value 0.5585 |
| Edge value | 0.0067 |
| Columns outside | 135 exactly 0 |
| Contiguity | `contiguous: true` |

`probes/probe-04-hail-thermal-drift-outcomes.seed1.ts` (`.out`), live tick with a pinned hail event at day 178 night:

| Column | `hailSwath01` | `qDay` before | `qDay` after | drop |
|---|---|---|---|---|
| 100 | 0 | 0.947 | 0.947 | 0.0002 |
| 150 | 0.386 | 0.947 | 0.927 | 0.0202 |
| 160 (centre) | 0.559 | 0.947 | 0.916 | 0.0310 |
| 175 | 0.302 | 0.947 | 0.931 | 0.0155 |
| 199 | 0 | 0.947 | 0.947 | 0.0002 |

Zone rollup: `gridQualityFactorFor(hailed, 'F-001', 'Z-01') = 0.942` versus the 0.916 swath centre.

## Verdict

- **Contiguous band — works.** The seeded swath is one coherent cross-column band (65 contiguous columns, smooth linear falloff to zero at the edges), not speckle; away from the band `hailSwath01` is exactly 0.
- **Reaches physical quality — works.** With a live hail event the band cells' `qDay` drops from 0.947 to 0.916 (centre), so the swath value is applied to `runningDayQ.physical` and closed into `qDay`.
- **Two different hail swaths coexist.** The crop-kill gate does **not** use `hailSwathForDay`: `agronomy.ts:1810` calls `weather.ts#hailSwathIntensity` (geographic, 600 m default band) and `hailDamageForField` (`:1826`) for both field and zone kill (`:2196`). The grid band is column-fraction based, so the two can disagree about the same field/day. The per-cell swath also only reaches `qDay` (a 0.10-sensitivity quality multiplier), never the stand-kill gate.
- **Hail active gate is farm-wide.** `hailActive` is `isEventActive(state.events, 'hail', tick)` — a single event toggles every field's grid swath to probability 1 on that tick, while the band position is seeded per field.

## Fixes

1. Make one swath authority (e.g. `hailSwathForDay`) feed both the grid physical debit and the crop-kill gate, or pass the geographic `hailSwathIntensity` into `updateDirtyChunks` instead of a local column-fraction band.
2. If the per-cell swath is meant to affect stand survival, expose it to `evaluateCropKillGates` per cell/zone rather than only via the field-level `hailIntensity`.
3. Publish the active swath geometry (`centreU`, `halfWidthU`, `peak`) in `GridFieldStats` so an agent can tell why a band of `qDay` fell.


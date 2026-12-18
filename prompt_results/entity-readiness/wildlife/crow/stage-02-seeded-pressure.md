# Stage 2 — Seeded seasonal pressure

**Verdict: Pass for reproducibility; a disclosure defect (CRW-03) is graded at stages 4 and 6.** The `crow` pressure is a seeded, baseline-free triangular band on the dedicated `wildlife` stream.

## Evidence matrix

| Material claim | Evidence class | Source symbol | Gate result |
|---|---|---|---|
| Pressure uses the dedicated `wildlife` stream | source-verified | `wildlife.ts#wildlifePressure` line 208–221: `rngPhaseCoordinate(yearIndex,'wildlife','field',field.id)` and `uniform(seed,'wildlife',clock.day,phase,index)`; `core/rng.ts#RNG_STREAMS` line 73 | Pass |
| Seeded uniform draw × `max(0,1−|day−200|/100)`, rounded to 2 dp | source-verified | `wildlifePressure` lines 221–227 | Pass |
| No baseline term; non-season species genuinely absent | source-verified | `wildlifePressure` comment + `seasonal = Math.max(0,1-distance/spread)` (lines 223–225); zero for non-host crops (lines 217–220) | Pass |
| Crow reproducible for a fixed seed | source-verified (arithmetic only; not runtime-probed) | `core/rng.ts#uniform` / `#rngPhaseCoordinate` are stateless and seed-addressed (lines 99–123) | Pass |
| Observation noise never publishes hidden truth at draw time | source-verified | `wildlife.ts#wildlifeObservation` lines 238–268: noisy `uniform(...,20+index)`, clamped 0..1, all-zero draw stays exactly zero | Pass at the observation-helper level; see CRW-01/02 for the status-surface leak |
| Band/vulnerability alignment | source-verified | `wildlifePressure` band positive days 101–299; `wildlifeVulnerableOnDay` gates 40–260 (lines 486–498) | **Defect CRW-03:** 261–299 has pressure but no vulnerability |

## Complete trace

- **Public tool/action:** `scout_wildlife` (draws the noisy estimate) and `get_wildlife_status` (reports observed pressure).
- **Exact schema:** generated fallback for `scout_wildlife`; `TOOL_ARG_KEYS_BY_NAME.scout_wildlife = ['noiseMultiplier','noise_multiplier']` (`input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, line 104). The handler pins `noiseMultiplier = 1` and echoes a supplied value in `ignoredArgs` (`tools/registry/wildlife.ts`, lines 46, 123–125), so a caller cannot tune the noise.
- **Registration and availability predicate:** phase `M/A/E`, field_work domain, single registration (same as stage 1); no hidden-state gate.
- **Handler:** `scout_wildlife` calls `wildlifeObservation(field, state.clock, seed, 1)` at `tools/registry/wildlife.ts` lines 60–65. Seed is `context.seed` or `'farmbench'`.
- **Engine mutation:** `recordWildlifeObservation` persists the noisy values as a `WildlifeObservationRecord` on `field.wildlife.observations` and creates the seam (`wildlife.ts#recordWildlifeObservation`, lines 771–826).
- **Scheduler/Night caller:** none for the pressure draw itself; `community.ts#wildlifeCropDamageNightSignals` consumes *observed* pressure at Night, not the hidden draw.
- **Persisted state and invariants:** only the noisy record is persisted; hidden pressure is recomputed from seed/day/field and never stored. Cap 12 records and 30-day freshness bound retention (`recordWildlifeObservation` lines 788–795).
- **Observation/alert:** `observe-alerts.ts` publishes `wildlifeObservation.pressure` with `basis:'advisory-projection'`, `settlementInput:false` (lines 3959–3968); stale reports null (`observedWildlifePressureStatus`, lines 586–622).
- **Ledger/NAV settlement:** scouting fee `scoutingCostCents(field.acres)` posts `crop_protection`/`cash` (tool lines 94–113); no settlement consumes the hidden draw directly.
- **Exact source symbol:** `src/farmbench/engine/wildlife.ts#wildlifePressure`, `#wildlifeObservation`, `#wildlifeVulnerableOnDay`, `#WILDLIFE_IDS`.

## Arithmetic check (source-derived, not a runtime probe)

For a planted corn/soybean/sunflower field on day 200, `seasonal = 1`, pressure is `round(U,2)` where `U` is the seed/day/field-indexed uniform draw. For day ≤ 100 or ≥ 300, `seasonal = 0` and pressure is exactly 0. The vulnerable gate (40–260) intersects the positive band to give an actual damage window of **days 101–260**. No harvest-horizon impossibility applies to crow's host crops (`run-config.ts#HARVEST_HORIZON_REQUIREMENTS`).

## Findings

- **CRW-03 (Medium)** — the band's 261–299 tail produces nonzero pressure outside the vulnerable window. See `findings-and-fixes.md`.

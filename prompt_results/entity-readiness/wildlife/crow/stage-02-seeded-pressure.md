# 2. Seeded seasonal pressure

## Verdict

**Fully functional** for reproducibility; **partially** against the published 40–260 window (WLD-CROW-04).

## Evidence matrix

| Claim | Finding | Source | Evidence class |
|---|---|---|---|
| Stream | `wildlife` in `RNG_STREAMS` | `core/rng.ts:74` | source-verified |
| Address | `rngPhaseCoordinate(yearIndex, 'wildlife', 'field', fieldId)` | `wildlife.ts:245–250` | source-verified |
| Draw | `uniform(seed, 'wildlife', clock.day, phase, index)` over `WILDLIFE_IDS` | `wildlife.ts:261` | source-verified |
| Seasonal band | `Math.max(0, 1 − |day − peakDay| / spreadDays)` | `wildlife.ts:270` | source-verified |
| Rounding | `Math.round(raw × seasonal × 100) / 100` (2 dp) | `wildlife.ts:271` | source-verified |
| No baseline | non-host crop → 0; day outside `[40, 260]` → 0; band has no floor term | `wildlife.ts:257–268` | source-verified |
| Reproducibility | same seed + yearIndex + day + fieldId ⇒ same draw | derived from the above | source-verified |
| Effective window | days 100–260 only (band is 0 for day ≤ 100) | `wildlife.ts:270` arithmetic | source-verified |
| Observation noise | separate `scout` coordinate, slot `20 + index`, noise `(raw − 0.5) × 0.5 × clamp(noiseMultiplier, 0.5, 2)`, clamped 0..1 | `wildlife.ts:278–320` | source-verified |
| All-zero shortcut | all-zero truth returns all zeros before noise | `wildlife.ts:288–291` | source-verified |

## Trace

- **Public surface**: consumed by `scout_wildlife` (via `wildlifeObservation`), `get_wildlife_status`, `install_wildlife_control` fallback, and `wildlifeFieldFactor` (hidden damage). No direct public exposure of the raw draw.
- **Handler**: `registry/wildlife.ts` passes `context.seed ?? 'farmbench'` (the dispatcher's run seed), not a caller-supplied value.
- **State**: `wildlifePressure` is pure (no persisted field); the persisted artefacts are observations (stage 6) and the optional seam.
- **Settlement**: none directly; the damage path re-derives hidden pressure every tick from the same stream (stage 4).
- **Repeatability**: `yearIndex` is part of the phase coordinate, so season 2 draws a different but seed-identical curve; the second season repeats exactly for the same seed.

## Findings

- **WLD-CROW-04 (Medium)**: `crow.vulnerableFromDay = 40` and `spreadDays = 100` around `peakDay = 200` make `seasonal = 0` for days 40–100, so the published 40–260 window collapses to 100–260. `wildlifeFlockPhase` reports `absent` on days 40–99 and `wildlifeExposureDaysForSpecies` publishes 120 (the cap) rather than the 220-day window.

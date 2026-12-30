# Stage 6 — Observation and alerts

## Scope

Verify `wildlifeObservation` (max age 30 days, 12 per field), `wildlifeAlerts` and
`buildObservation` disclose the species, pressure, threshold, active controls and the
next enabling tool, and never publish hidden pressure.

## Evidence

| Claim | Source symbol | Evidence class |
|---|---|---|
| Noisy observation draw | `src/farmbench/engine/wildlife.ts#wildlifeObservation` (line 278) | source-verified |
| Bounded observation append + seam activation | `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (line 862) | source-verified |
| 12-record cap with stale pruning | `recordWildlifeObservation` lines 872–881; `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` line 177 | source-verified |
| 30-day freshness | `src/farmbench/engine/wildlife.ts#freshWildlifeObservation` (line 632) | source-verified |
| Status reports null on stale | `src/farmbench/engine/wildlife.ts#observedWildlifePressureStatus` (line 695) | source-verified |
| Confidence curve | `wildlifeObservationConfidencePct` (line 662) | source-verified |
| Alerts disclose species + pressure + enabling tool | `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (line 920) | source-verified |
| Crop-damage complaint | `wildlifeCropDamageComplaint` (line 730), consumed in `community.ts` line 1352 | source-verified |
| Alerts wired into the observation | `src/farmbench/engine/observe-views.ts` line 7611 | source-verified |
| Top-level control catalogue in observation | `src/farmbench/engine/observe.ts` lines 870–898 (`controls`, `species` with `economicThreshold`, caps, `enablingTool`) | source-verified |
| Per-field observation block | `src/farmbench/engine/observe-alerts.ts` lines 4541–4686 (`pressure`, age, confidence, stale, species[], controls[], basis `advisory-projection`, `settlementInput: false`) | source-verified |
| Status tool | `get_wildlife_status` (`registry/wildlife.ts` lines 181–285) | source-verified |

## Trace

- **Observation write**: `scout_wildlife` calls `wildlifeObservation` (noisy) then
  `recordWildlifeObservation`; charges `scoutingCostCents(field.acres)` only if a
  record is written; returns `seamActive`, `damageModelActivated`, `values`.
- **Alerts**: `wildlifeAlerts(state)` loops fields with a seam and a fresh sighting;
  fires only when observed pressure ≥ 0.3; picks the top species; names
  `enablingTool` as `scout_wildlife` when a control is active else
  `install_wildlife_control`; adds a `crop_damage` complaint alert at ≥ 0.55.
- **Observation projection**: `buildObservation` publishes the static catalogue
  (`controls`, `species`, `maxControlsPerField`, `maxDamageShare`,
  `cropValueCentsPerAcre`, `enablingTool`) and every field's
  `wildlifeObservation` with `basis: 'advisory-projection'` and `settlementInput:
  false`, plus `fieldFactor` (hidden truth, RAB-01).
- **Settlement**: none; these are advisory reads only.
- **Invariants**: observation values must be finite 0..1; caps enforced.

## Gate result

- **Observable** — Partial: species, threshold, controls and next tool are disclosed;
  but `fieldDamageFactor` / `fieldFactor` expose the exact hidden pressure and, on a
  stale sighting, the status tool falls back to hidden `wildlifePressure` to produce
  recommendations and `economicPayback` (RAB-01).
- **Recoverable** — Partial: alerts include `enablingTool`; the status tool does not
  return an `enablingTool` field on a stale read.
- **Non-destructive** — Yes; reads and alerts mutate nothing.

## Findings

- RAB-01 (High).
- RAB-08 (Low, observation-noise false negative).

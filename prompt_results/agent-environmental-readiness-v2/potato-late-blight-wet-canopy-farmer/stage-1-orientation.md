# Stage 1 — Orientation

Does the field readout expose wet-canopy days, prior-potato history and blight
pressure before treatment decisions?

## Evidence matrix

| Capability | Available? | Source | Evidence class |
| --- | --- | --- | --- |
| Blight pressure on field view | Yes | `src/farmbench/engine/observe-views.ts:2106` | source-verified |
| Blight pressure in observability tool | Yes | `src/farmbench/tools/registry/observability.ts:832`, `:1074` | source-verified |
| Blight alert | Yes | `src/farmbench/engine/observe-alerts.ts:1288` | source-verified |
| Scout observation of pressure (noisy) | Yes | `src/farmbench/tools/registry/field-work.ts:874-883` | source-verified |
| Wet-canopy day count | No (only instantaneous pressure) | `src/farmbench/engine/crop-quality.ts:63-102` | source-verified |
| Prior-potato season count exposed | Indirect (field history drives pressure, not shown as a counter) | `src/farmbench/engine/agronomy.ts:1493-1495` | source-verified |

## Per-stage trace

- **Tool/schema:** `scout_field` and the observability field view.
- **Registration/availability:** field view is part of the standard observe
  slice; `blightPressure` is emitted when `field.cropQuality` exists.
- **Handler:** `src/farmbench/tools/registry/field-work.ts` scouting branch.
- **Engine mutation:** read-only orientation; pressure is written by agronomy
  at Night (`agronomy.ts:1511-1514`).
- **Scheduler/Night caller:** agronomy tick.
- **Persisted state/invariants:** `FieldCropQualityState.blightPressure` is a
  unit interval (`state/invariants-sensing-marketing-water.ts:152-153`).
- **Observation/alert:** observe-views and observe-alerts both read it.
- **Ledger/NAV:** none at this stage.
- **Source symbol:** `potatoBlightPressure` at
  `src/farmbench/engine/crop-quality.ts:63`.
- **Evidence class:** source-verified.

## Assessment

Orientation is usable: an agent can read blight pressure, scout it with
uncertainty, and receive an alert. What is missing is the *history* view the
lens asks for: there is no "wet-canopy days this season" counter and no explicit
prior-potato-season readout, so the agent must infer pressure from a single
snapshot. That gap is recorded as finding FB-PLB-02.

# Field-microclimate farmer — audit index

**Lens:** per-field frost pockets, elevation, hail exposure and drydown making identical regional weather produce different field outcomes. **Verdict: field profiles are real and applied in weather/phenology, but several harvest/observation surfaces still drop them — 5 current findings (3 medium, 2 low); 1 previously reported high/medium item is now resolved.**

Re-run against current `src/` (working tree `b22a8a34`). Claims re-checked by direct source reads; the resolved item is documented in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited current source symbol.
- `[runtime-probed]` — not used (no `bun` runner).
- `[committed-artifact]` — prior committed deliverable used only for before/after comparison.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Partial | `get_field_microclimate` publishes resolved profiles; general observation hides implicit ones (M5) |
| 2 Field resolution | Works | Regional weather resolves to field weather via profile offset/elevation/hail multiplier |
| 3 Frost and elevation | Works-with-caveat | Offsets change night temperature and stand risk; harvest gate uses regional forecast only (M4 residual) |
| 4 Hail exposure | Works | `hailDamageForField` applies the field multiplier to a swath |
| 5 Drydown | Partial | Drydown rate drives harvest moisture, but the cited `drying.ts` symbol is the wrong mechanism (M1, M2) |
| 6 Differential harvest | Partial | `frostHarvestGate` is now wired into two creation paths (resolved), but settlement reads the raw seam (M2) |
| 7 Profit | Works-with-caveat | Profiled fields diverge; only one default field is profiled and the grid path ignores profiles (M3, L6) |

## Design docs consulted

`lat.md/weather.md#Field weather` (19–24), `lat.md/spatial-realism.md#Grid truth` (15), `lat.md/crops.md#Yield and harvest` (27) and `#Crop development` (19), `lat.md/tool-domains.md#Schema fallbacks` (47), plus `README.md`.

## File index

- `stage-1-orientation.md`, `stage-2-field-resolution.md`, `stage-3-frost-and-elevation.md`, `stage-4-hail-exposure.md`, `stage-5-drydown.md`, `stage-6-differential-harvest.md`, `stage-7-profit.md`.
- `findings-and-fixes.md` — severity-ranked findings, fixes, and the resolved item.

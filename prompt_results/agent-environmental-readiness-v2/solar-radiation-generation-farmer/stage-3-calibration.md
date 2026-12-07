# Stage 3 — Calibration

Is solar output anchored to a real climate (`AMES_ANCHOR`)?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `AMES_ANCHOR` (`src/farmbench/engine/calibrated-weather.ts:18-28`) |
| Reachable | Yes | Imported by `weather.ts:22` and `diversified-enterprises.ts:11` |
| Executed | Yes | Used in `clearSkySolarMj` and `fallbackClearSkySolarMj` |
| Effective | Yes | Sets the annual irradiation basis |
| Observable | Yes | `solarAnchorGapMj` via `amesSolarAnchorGapMm` (`observe-views.ts:1748`) |
| Settled | n/a | Constant |
| Repeatable | Yes | Constant |

## Per-stage trace

- `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` is the Ames/ISU 1991–2020 normal
  (`calibrated-weather.ts:28`), documented in `lat.md/weather.md`.
- The live generator divides the clear-sky curve by the shared clear-sky mean and
  multiplies by the anchor (`weather.ts:360-365`).
- The no-climate fallback is anchor-normalized identically
  (`diversified-enterprises.ts:722-737`), so a session without a weather seam
  does not price a different irradiation basis.

## What works

Solar is tied to a published station normal, not an arbitrary constant, and the
settlement fallback shares the same basis. Calibration is real.

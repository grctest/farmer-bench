# Stage 1 — Orientation

**Verdict: fully functional.** Crop/stage, product label, weather-driven wind/inversion, buffer geometry and scouting reads are all exposed before booking.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_crop_protection_label` (observe, phase `*`, read-only), `get_field_status`, `get_observation`, `get_drift_risk`, `scout_field` (field_work, phase `*`) | source-verified |
| Reachable | pass | read-only; optional `productId`/`fieldId`/`zoneId` | source-verified |
| Executed | pass | label table enumerates `CROP_PROTECTION_LABELS` with `productLabel`; scout reads stand/zone/sensors | source-verified |
| Effective | pass | `stageLadder`, `reiModes`, PHI/wind/buffer/stage fields published per product | source-verified |
| Observable | pass | `driftComplaintRisk` and `nearestSensitiveNeighbour` feed the drift read | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools/schemas: `get_crop_protection_label` (`src/farmbench/tools/registry/w3-read-tools.ts:220`), `scout_field` (`src/farmbench/tools/registry/field-work.ts:699`), `get_drift_risk`, `get_field_status`.
- Handler/engine: `CROP_PROTECTION_LABELS`, `protectionProductLabel`, `CROP_STAGE_LADDER`, `REI_OVERRIDE_MODES`; `dailyWeather`, `driftComplaintRisk`.
- Persisted state: field stand stage, `field.rei.untilTick`, `distanceToWaterM`, zone spray rates.
- Observation: label table with raw L/ac values and the derived `productLabel`.
- Ledger/NAV: none.

## Notes

Orientation is complete for the persona. The one hidden fact is policy: the effective `strict` default is not shown in the label table, so an agent cannot tell that strict blocking is on by default (LA-2).

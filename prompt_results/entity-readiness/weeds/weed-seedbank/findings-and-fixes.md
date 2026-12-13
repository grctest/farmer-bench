# Findings and fixes - weed seedbank

All findings are **source-verified** (no runtime probe). Severity counts: 0 Critical, 0 High, 1 Medium, 2 Low.

| ID | Severity | Stage | Summary |
|---|---|---|---|
| WS-01 | Medium | 2 | `advanceWeedSeedbank` control branch has no production caller; projection assumes a different control law |
| WS-02 | Low | 6 | Three agent surfaces disagree on seedbank disclosure (raw / band / absent) |
| WS-03 | Low | 7 | "Escaped" boolean growth saturates the seedbank in ~15 days; alert only at medium stage |

## WS-01 - Control branch without a production caller

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1453-1461); `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1249-1266); `#projectWeedSeedbank` (1273-1322); `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` (1079-1090).
- Why: the nightly caller hardcodes `controlled: false`; only the advisory projection passes `true`. Production control is multiplicative in the work-order completion path, so the projection's `-0.18` per event does not describe the live world and the documented control term is untested in production.
- Fix: derive `controlled` from completed weed orders in the 21-day window (shared with `weededRecently`), or make the projection call `mechanicalSeedbankAfter`/the spray kernel and drop the unused parameter.
- Positive regression: one completed pass, seedbank 0.5 -> live reduction and projection reduction agree within rounding.
- Negative regression: no pass -> `controlled` false, projection with zero controls matches the live growth.

## WS-02 - Inconsistent seedbank disclosure

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/observability.ts` (974); `src/farmbench/engine/observe-views.ts` (2940-2962); `src/farmbench/tools/registry/field-work.ts` (874-1007).
- Why: `get_field_status` publishes the raw value, the observation tail publishes a band explicitly described as never the raw value, and `scout_field` publishes neither.
- Fix: one documented disclosure policy across the three surfaces; at minimum name `get_field_status` in the scouting output as the raw reader.
- Positive regression: the same field reports the same stage and the same raw-or-band policy on all three surfaces.
- Negative regression: an undefined seedbank stays null/absent.

## WS-03 - Fast saturation from boolean escape growth

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1453-1461); `src/farmbench/engine/observe-alerts.ts` (2272).
- Why: 0.06/day from the default 0.15 reaches 1.0 in ~15 days; the alert starts only at the medium stage, so the early window is the only meaningful control window.
- Fix: optional - scale growth by observed pressure; otherwise document the saturation in the weed-risk advisory.
- Positive regression: a weeded field stays near its opening seedbank.
- Negative regression: an unweeded field clamps at 1.0.

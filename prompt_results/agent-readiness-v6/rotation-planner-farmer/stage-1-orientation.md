# Stage 1 — Orientation

**Verdict: fully functional.** Field and zone history, current stands and planting prerequisites are readable before committing.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_field_status` (`include_zones`), `get_zone_detail`, `get_crop_guide`, `get_observation` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | field view includes `fieldHistory`, `zoneHistories`, `cropStand`, soil reads | source-verified |
| Effective | pass | four-season bounded history is exposed; zone detail exposes per-zone series | source-verified |
| Observable | pass | `buildZoneAlerts` (`zone-observability.ts`) names enabling tools | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_field_status`, `get_zone_detail`, `get_crop_guide`, `get_observation` (`registry/observability.ts`, `w3-read-tools.ts`).
- Engine read: `fieldHistory`/`zoneHistories` via `FieldState`; `buildObservation`; `buildZoneAlerts`.
- Persisted state: `fieldHistory` (last 4), `zoneHistories` (last 4 each), `zones[].priorCropHistory`.
- Observation: zone alerts and acceptance readouts (`rotationAcceptance` in observability).
- Ledger/NAV: none.

## Notes

Pagination is bounded by the field and zone arrays; no page can hide a field from the history read, and the four-season bound is explicit in `withFieldHistory` (`field-history.ts:45`).

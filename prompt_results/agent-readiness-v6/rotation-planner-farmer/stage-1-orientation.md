# Stage 1 — Orientation

Discover field/zone crop history, years-since, stands, soil constraints and
planting prerequisites before committing a plan.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `get_field_status` (with `include_zones`), `get_zone_detail`, `get_crop_guide`, `get_observation` registered in the field/observe groups. |
| Reachable | Read-only, phase `*` / field domain; no hidden state. |
| Executed | Handlers read `field.fieldHistory`, `field.zoneHistories`, `field.zones` directly. |
| Effective | History is persisted on the field (bounded to four seasons; field-history.ts). |
| Observable/recoverable | Observation exposes rotation pathogen pressure via `observability.ts:651`. |
| Settled/durable | History written by `withFieldHistoryOncePerCropYear` (crop-completion.ts:1562, crop-operations.ts:1438). |
| Repeatable/economical | Read-only. |

## Per-stage trace

- **Tool/schema:** `get_field_status {include_zones?}`, `get_zone_detail {zoneId}`,
  `get_crop_guide {cropId?}`, `get_observation {}`.
- **Registration/availability:** observability entries in
  `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- **Handler:** `buildObservation` (`src/farmbench/engine/observe.ts`),
  `rotationPathogenPressure` surfaced at observability.ts:651.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `field.fieldHistory`, `field.zoneHistories`.
- **Observation/alert:** rotation pressure readout.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- **Evidence class:** source-verified.

## Notes

History records are bounded to the last four seasons
(`field-history.ts#withFieldHistory`), so "years since" is only accurate within
that window; older rotations are not visible. Zones merge to a field history via
`mergeFieldZoneHistoriesToField` (field-history.ts:339).

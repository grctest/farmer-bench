# Stage 7 - Observation and alerts (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

Alerts are published through the observation tail and status tools, but the
freeboard alert is unreachable (PIT-07) and the MMP-overdue alert disappears
once the Night penalty marker is written (PIT-09).

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Manure alerts | `manureAlerts` - `engine/manure-storage.ts:1127-1214` | source-verified |
| Observation join | `observe-views.ts:3413` (`...manureAlerts(state)`) | source-verified |
| Readiness view | `manureReadinessObservation` - `engine/observe.ts:2823-2864` | source-verified |
| MMP cadence readout | `mmpCadenceView` - `engine/manure-storage.ts:1233-1293` | source-verified |
| Waste collection due | `wasteCollectionDue` - `engine/waste-system.ts:125-132`; disclosed `tools/registry/operations.ts:108-143` | source-verified |
| Notice enabling map | `MANURE_OVERFLOW` -> `manage_manure` - `observe-alerts.ts:3358` | source-verified |

## Trace

- `manureAlerts` emits near-capacity (>=80% or <=7 days to full), reconciliation,
  MMP-overdue, cured and turn-due alerts, each with an `enablingTool`.
- `manage_manure status` additionally publishes both generation estimators with
  labels, per-facility fill/freeboard/days-to-full, windrow state, haul usage
  and `mmpCadence`.
- `buildObservation` exposes MMP cadence and per-facility days-to-full with the
  `manage_manure` enabling tool.

## Defects evidenced here

- PIT-07: the `manure:unsafe_freeboard` branch (`manure-storage.ts:1154-1168`)
  sits in the `else` of `fill >= 0.8 || daysToFull <= 7`. When fill < 0.8 the
  freeboard check `capacity - level >= 0.1*capacity` is always true, so the
  alert can never fire.
- PIT-09: `mmpCadenceView` skips a due year once `mmp_penalized:<year>` is in
  applications (`:1270-1283`), so the alert clears while the annual fee is
  still unpaid; `get_mmp_status` still shows the arrears.

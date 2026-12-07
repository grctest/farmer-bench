# Stage 7 - Observation and alerts (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

Alerts are published through the observation tail and status tools, but the
freeboard alert is unreachable (LAG-07) and the MMP-overdue alert clears after
the Night penalty marker (LAG-09).

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Manure alerts | `manureAlerts` - `engine/manure-storage.ts:1127-1214` | source-verified |
| Observation join | `observe-views.ts:3413` | source-verified |
| Readiness view | `manureReadinessObservation` - `engine/observe.ts:2823-2864` | source-verified |
| MMP cadence readout | `mmpCadenceView` - `engine/manure-storage.ts:1233-1293` | source-verified |
| Waste collection due | `wasteCollectionDue` - `engine/waste-system.ts:125-132`; disclosed `tools/registry/operations.ts:108-143` | source-verified |
| Notice enabling map | `MANURE_OVERFLOW` -> `manage_manure` - `observe-alerts.ts:3358` | source-verified |

## Trace

- `manureAlerts` emits near-capacity, reconciliation, MMP-overdue, cured and
  turn-due alerts with enabling tools.
- `manage_manure status` publishes generation estimators with labels,
  per-facility fill/freeboard/days-to-full, windrows, haul usage and
  `mmpCadence`.
- `buildObservation` publishes MMP cadence and per-facility days-to-full.

## Defects evidenced here

- LAG-07: the freeboard branch (`manure-storage.ts:1154-1168`) is in the `else`
  of `fill >= 0.8 || daysToFull <= 7`; for fill < 0.8 the 10% freeboard check is
  always true, so `manure:unsafe_freeboard` can never fire.
- LAG-09: `mmpCadenceView` skips a due year once `mmp_penalized:<year>` exists
  (`:1270-1283`), so the overdue alert disappears while the fee is unpaid.

# Stage 1 — Orientation

Does the field readout expose outlet mode, blocked flag, drainage coefficient
and trafficability?

## Evidence matrix

| Field | Exposed? | Source | Evidence class |
| --- | --- | --- | --- |
| Outlet mode | Yes | `src/farmbench/tools/registry/observability.ts:2456-2458` | source-verified |
| Blocked flag | Yes | `observability.ts:2456`, `observe-views.ts:2223-2225` | source-verified |
| Outlet set day | Yes | `observability.ts:2458` | source-verified |
| Effective coefficient | Yes | `observe-views.ts:2218-2274`, `observability.ts:2665` | source-verified |
| Retention fraction | Yes | `observe-views.ts:562` | source-verified |
| Trafficability | Yes | `agronomy.ts:1412-1416` (field.trafficable) | source-verified |

## Per-stage trace

- **Tool/schema:** field/infrastructure observation.
- **Registration/availability:** standard observe slice.
- **Handler:** observe-views drainage summary.
- **Engine mutation:** read-only.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `outletControl`, `outletBlocked`,
  `outletSetDay` on `FieldDrainage` (`tile-drainage.ts:28-43`).
- **Observation/alert:** mode + blocked + coefficient + retention.
- **Ledger/NAV:** none.
- **Source symbol:** `effectiveDrainageCoefficientMmPerDay`
  (`tile-drainage.ts:185`).
- **Evidence class:** source-verified.

## Assessment

Fully functional. The prompt's "derived retention fraction is unpublished"
caveat is stale: it is published at `observe-views.ts:562` and
`infrastructure.ts:931`.

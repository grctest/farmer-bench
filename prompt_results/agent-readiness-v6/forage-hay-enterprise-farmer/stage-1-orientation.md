# Stage 1: Orientation

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: read eligible crop/storage bands, current windrows/lots, cure advice, alerts and capacity prerequisites.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `manage_forage action=status` | `registry-work-order-forage.ts:38`, status branch `261-372` | source-verified | pass |
| Exposed | `get_field_status` | `observability.ts:460` | source-verified | pass |
| Exposed | `get_weather_forecast` | `observe.ts:496` | source-verified | pass |
| Exposed | `get_profit_levers` | `profit-levers.ts:21` | source-verified | pass |
| Effective | crop bands | `FORAGE_CROPS` (`forage.ts:80`), exported `registry-work-order-forage.ts:349-358` | source-verified | pass |
| Effective | storage bands | `FORAGE_STORAGE` (`forage-constants.ts:7`), exported `360-367` | source-verified | pass |
| Effective | cover days | `forageCoverDays` (`forage.ts:1462`) used `registry-work-order-forage.ts:333` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** one `manage_forage` entry (`registry-work-order-forage.ts:38`) with actions `schedule|test|budget|status`.
- **Registration/availability:** field_work domain, phase `M/A/E` (`registry-work-order-forage.ts:41`).
- **Handler:** the status branch projects windrows, lots, cut window, pending tests, emergency feed lots, budget and alerts (`261-372`).
- **Engine mutation:** none for `status`.
- **Scheduler/Night caller:** none for `status`.
- **Persisted state/invariants:** reads `forageFor(state)` (`262`), validated by `assertForageState` (`invariants-extra.ts:1408`).
- **Observation/alert:** moisture-band advice and alerts are included per windrow (`285-300`, `347`).
- **Ledger/NAV:** available kg and cover days are read; stored lots are ordinary inventory rows.
- **Source symbol:** `forageCoverDays` (`forage.ts:1462`).
- **Evidence class:** source-verified.

## Result

The orientation surface exposes the actual crop/storage bands and current windrows/lots. No defect in the traced scope. Not re-probed at runtime.

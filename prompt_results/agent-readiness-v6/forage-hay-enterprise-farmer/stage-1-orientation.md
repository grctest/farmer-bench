# Stage 1 — Orientation

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`manage_forage action=status`, `get_field_status`, `get_weather_forecast`, and `get_profit_levers`: verify eligible crop/storage bands, current windrows/lots, cure advice, alerts, and capacity prerequisites.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (`manage_forage` `status`), `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | one `manage_forage` registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `action`, `operation` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | action enum checked in handler switch |
| Handler | `status` case in `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | returns windrows/lots/pendingTests/availableKg/coverDays/budget |
| Engine mutation | none (read-only) | — |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `src/farmbench/engine/state/types.ts#ExtendedSystemsState` | bounded fields/lots/tests |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/observe.ts#buildObservation` | domain alerts published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync` | stored hay value available |

## Positive path

`status` returns per-windrow `targetMoisturePct` and `cureAdvice`, lot records with `testedRfv`, `pendingTests`, `availableKg`, `coverDays`, and `budget`. Weather forecast and profit levers supply capacity/prerequisite context.

## Negative / guard path

Empty forage state yields empty windrows/lots, zero cover days, and no alerts. Reads are non-destructive.

## Findings

- **F23-01 (Medium):** the `status` payload does not include the eligible `FORAGE_CROPS` set (only `alfalfa`) or `FORAGE_STORAGE` bands, so an agent cannot discover eligibility from status and must infer it from `UNKNOWN_PRODUCT` rejections. Fix: add `eligibleCrops: Object.keys(FORAGE_CROPS)` and `storageOptions: FORAGE_STORAGE` to the status data in `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`.

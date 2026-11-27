# Stage 3 — Cutting and curing

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`manage_forage action=schedule operation=mow_forage` then `rake_forage`: work-order effects, seeded weather, `advanceForageNight`, rain/moisture/quality changes, and actionable blocked/recovery notices.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (`schedule`) | one `manage_forage` registration; `FORAGE_OPERATIONS` gates operation |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `operation`, `cropId`, `fieldId`, `storageId` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | operation enum validated in handler |
| Handler | `schedule` case → `createOperationWorkOrder` | binds a resource or queues |
| Engine mutation | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/scheduler/index.ts#runScheduler` | mow/rake create windrows with moisture/quality |
| Scheduler / Night caller | `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night cures windrows, applies rain hits |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertForageState` | windrow fields bounded |
| Observation | `manage_forage status` windrow `cureAdvice`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` | actionable cure guidance |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | field-work costs posted once |

## Positive path

Mow/rake completions create windrows with target moisture from `FORAGE_CROPS.alfalfa.targetMoisturePct`; `advanceForageNight` lowers moisture and applies seeded rain, lowering quality on rain hits. `status` reports `ready` cure advice at or below target moisture.

## Negative / guard path

Unknown operation returns `VALIDATION_ERROR`; ineligible stand returns a specific rejection with enabling tool. Work orders that cannot bind a resource queue with an actionable notice rather than silently advancing.

## Findings

No stage-specific finding.

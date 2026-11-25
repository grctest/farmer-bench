# Stage 1 — Orientation

## Stage verdict

Partially functional. Machinery status, shop due/status actions and observation are registered and read persisted state, but due truth is boolean-only and alerts carry no enabling tool (source-verified; runtime not re-probed).

## Scope

Verify `get_machinery_status`, `manage_shop action=due|status` and `get_observation`: condition, engine hours, service countdown, parts ETAs/on-hand stock, bay hours, open jobs, grounded/out-of-service state and recovery tools.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_machinery_status`/`schedule_maintenance` in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `manage_shop` in `src/farmbench/tools/registry/shop.ts#shopToolEntries` (:28, actions at :34-88). | source-verified |
| Provider schema / fallback / aliases | `action=due|status`, `partId`, `quantity` in fallback keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `shopToolEntries` due/status invokes. | source-verified |
| Engine mutation | Read-only; `src/farmbench/engine/shop.ts#maintenanceDue` (:204), `#shopFor`, `#onHandParts`. | source-verified |
| Scheduler / Night caller | None for reads. | source-verified |
| Persisted state / invariants | Machine condition/hours/jobs; `assertStateInvariants`. | source-verified |
| Observation | `shopAlerts` at `shop.ts:371-395` (event messages, no enabling tool); `buildObservation`. | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun`. | source-verified |

## Positive path

The agent reads machinery status and shop due/status to see condition, hours, parts on hand, bay capacity and open jobs.

## Negative / guard path

Unknown machine/action returns a validation error without mutation. The only defect is diagnostic depth (MSH-05).

## Citations

`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/shop.ts#shopToolEntries` (:34-88); `src/farmbench/engine/shop.ts#maintenanceDue` (:204, :214), `#shopAlerts` (:371).

## Stage findings

- **MSH-05 — Medium — still-open:** boolean-only `overdue` and no enabling tool in shop alerts; see findings-and-fixes.md.

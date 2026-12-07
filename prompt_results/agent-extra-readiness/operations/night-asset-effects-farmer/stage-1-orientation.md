# Stage 1 - Orientation

Does the agent see automation profiles, power status and service state before each night?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `get_automation_status`, `get_power_status`. |
| Registration/availability | Both are registered operations tools (`src/farmbench/tools/registry/operations.ts:734-779`). |
| Handler | Status returns each asset (kind, linked id, condition, `wornOut`, `serviceDue`, enabling tool), all profiles, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, labour, service observation, condition alerts and security state (`src/farmbench/tools/registry/operations.ts:742-777`). |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Reads the same state the Night loop consumes. |
| Persisted state/invariants | Reads `extendedSystems.automationAssets`, `power`, `automation.rules`. |
| Observation/alert | `automationServiceObservation` and `automationAssetConditionAlerts` (`src/farmbench/engine/automation-assets.ts:600-679`). |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/tools/registry/operations.ts` (`get_automation_status`); `src/farmbench/engine/automation-assets.ts#automationServiceObservation`. |
| Evidence class | source-verified. |

## Trace

Before Night the agent can see which assets are installed, their condition and service-due status, the rated load versus backup capacity, the labour still required, and whether cameras are powered. Power status is a separate tool. The Evening prompt names the Night-resolving tools (`lat.md/scheduler.md#Standing night automations`).

This stage is functional.

# Stage 1 — Orientation (solo)

**Stage verdict:** Partially functional.

**Scope:** `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers`: hours, fatigue, blocked capabilities, payable wall, queue state, resume conditions and next enabling tools without a crew view.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/labor.ts#laborToolEntries` | source-verified | Read tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read-only tools. |
| Handler | `src/farmbench/tools/registry/scheduler.ts:934-1004` (`get_work_order_resume`), `src/farmbench/tools/registry/labor.ts:445-472` | source-verified | Resume forecast and owner reads. |
| Engine mutation | `src/farmbench/engine/observe-views.ts` | source-verified | Read-only. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `#ownerHoursForState`, `#schedulableCrewSlots` | source-verified | Single-source capacity. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Persisted read re-validated. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | source-verified | Opportunities labeled with tool/requires. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | No orientation posting. |

## Positive path

The solo owner sees owner status (fatigue/injury), action capacity, payable runway, work orders with resume conditions and labeled profit opportunities; `crewHint` is advice, not a prerequisite.

## Negative / guard path

`blockedCapabilities` are not published as a dedicated read field in current tools; owner unavailability is disclosed through `ownerStatusPayload` and activation result codes instead. No crew view is required for solo play.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).

# Stage 1 — Orientation

## Intent and design citations

`lat.md/tools.md#Observations` requires fields, herds, owner capability, payable/cash runway, work orders, alerts, deadlines, opportunities, and previous-day results. `lat.md/scheduler.md#Capacity` requires observation capacity to agree with dispatch. `lat.md/finance.md#Obligations, tax, and bankruptcy` requires the payable wall to use the same items as `get_upcoming_obligations`.

## End-to-end trace

| Dimension | Status | Current evidence |
|---|---|---|
| Public schema / registration | Works | `get_observation`, `get_action_capacity`, `get_owner_status`, `get_wellbeing_status`, `get_upcoming_obligations`, and field/herd/inventory reads are registered in `src/farmbench/tools/registry/observe.ts`, `registry/scheduler.ts`, and `registry/finance.ts`. None requires an employed worker. |
| Availability | Works | `availableToolsForState` filters phase, domain prerequisites, livestock-only tools, and external-labor policy (`src/farmbench/tools/registry.ts:480`). Core reads remain available with `state.labour === undefined`. |
| Dispatcher route | Works | Reads are accepted in interactive phases and reflection; rejected reflection reads do not consume a round (`src/farmbench/runner/dispatcher.ts:629`). `get_observation` receives round telemetry at `dispatcher.ts:1462`. |
| State mutation | Works | `buildObservation` is a projection; reads return the same state. Invariant-checked state is produced by ticks and tool mutations, not by observation. |
| Scheduler / capacity | Partial | `capacityResourcesForState` correctly derives solo crew as `1 + employed` (`src/farmbench/engine/scheduler/capacity.ts:79`). `get_action_capacity` reports reserve-adjusted hours and owner hours (`src/farmbench/tools/registry/scheduler.ts:171`). The compact observation instead publishes raw `crewSlots`/`machineSlots` (`src/farmbench/engine/observe-views.ts:1958`), so it can overstate usable capacity during injury and counts attachments as machines. |
| Night settlement | Works | `cashFlow` is built from `upcomingObligationItems(state, 14)` (`src/farmbench/engine/observe-views.ts:1918`), the same source used by the obligations tool. The canonical opening lease creates a 54,000¢ day-1 installment (`src/farmbench/engine/scenario.ts:319`; `src/farmbench/catalog/data/parcels.json:14`). |
| Observation | Partial | Alerts, deadlines, notices, opportunities, pending inputs, storage, contractor bookings, and previous-day results are emitted by `src/farmbench/engine/observe.ts#buildObservation`. The healthy-owner view is omitted; the owner view appears only when an injury/lifecycle seam exists (`observe.ts:1344`). |
| Invariants | Works | `assertStateInvariants` runs at validated tick boundaries and persisted reads (`lat.md/invariants.md#Invariant hub`). Observation does not create a second mutation path. |
| Economics | Works with limits | Cash, debt, operating line, NAV, payables, inventory, and asset values are visible. Opening NAV 21,134,000¢ and seed outcomes are committed artifact evidence, not newly measured values. |
| 365-day feasibility | Partial | A solo agent has enough baseline information to orient and plan, but false tool hints and injury-capacity readouts can cause wasted rounds or unsafe work. See F11/F12. |

## What works

- `crewStrategyHint` now says a solo run is viable and hiring/delegation are optional (`src/farmbench/engine/labour-management.ts:133`). This closes the old misleading-hire hint.
- `allowExternalLabor` is published, and the four external-labor tools are hidden/gated when it is false (`src/farmbench/tools/registry.ts:492`; `src/farmbench/runner/dispatcher.ts:968`).
- `get_action_capacity` includes `ownerHoursBudget`, `ownerHoursUsed`, reserve-adjusted `availableCrewHours`, `schedulableCrew`, and `ownerStatus` (`src/farmbench/tools/registry/scheduler.ts:221`). The prior unwired-helper finding is FIXED.
- The dispatcher attaches `{used,left,max,phase}` to tool-level `get_observation` data (`src/farmbench/runner/dispatcher.ts:1462`), closing prior NEW-3.
- The payable wall and cash-runway alert are state-derived and actionable (`src/farmbench/engine/observe-views.ts:1918`).

## Broken or missing

### F11 — Medium — orientation can name nonexistent tools and overstate capacity

`reserveAlerts` publishes `enablingTool: 'feed_livestock'` for low feed (`src/farmbench/engine/livestock-reserves.ts:790`), but no tool with that name is registered. `nutritionShareAlerts` repeats it (`livestock-reserves.ts:866`), and `domainObservationAlerts` publishes `supplement_minerals` as a tool even though it is a `manage_livestock` action (`src/farmbench/engine/observe-alerts.ts:1235`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:1054`). The canonical opening herd has zero feed/water reserves (`src/farmbench/engine/scenario.ts:147`), so the bad feed hint is immediately relevant.

The compact observation's `capacity` uses raw resource counts, not `phaseCapacity`/`schedulableCrewSlots`, and omits owner hours. During convalescence, `owner.capacityMultiplier` can be below one while `owner.laborFactor` remains binary `1` (`src/farmbench/engine/observe.ts:1353`).

### F12 — Medium — recovery alternatives and expected date are not reliably actionable

The dispatcher's `blockedAlternatives` filters by registered availability (`src/farmbench/tools/tool-codes.ts:120`), which fixes the old static-list defect. It still includes `end_day` outside reflection, where `end_day` returns `NOT_IN_REFLECTION` (`src/farmbench/runner/dispatcher.ts:1225`). `advance_one_day` is the valid full-day tool but is not offered.

The observation path uses `ownerRecoveryGuidance` directly (`src/farmbench/engine/observe.ts:1371`), whose owner-only list always includes `rest_until_fit` and `end_day` (`src/farmbench/engine/wellbeing-system.ts:505`). `rest_until_fit` is available only while fully unavailable (`src/farmbench/tools/registry/labor.ts:449`). `expectedRecoveryDay` adds remaining nights to the crop-year day without wrapping the year (`wellbeing-system.ts:517`).

## Exact fix direction

- Replace action aliases in alerts with registered tool names plus action metadata; add a registry-wide assertion that every published `enablingTool` resolves through `findTool`.
- Build observed capacity from the same reserve-adjusted values as dispatch, and publish a compact healthy-owner capacity block.
- Make recovery alternatives phase-aware: `advance_one_day` outside reflection, `end_day` only in reflection, and `rest_until_fit` only while callable. Compute expected recovery with absolute run days.

## Stage verdict

**PARTIAL.** Solo orientation is broadly usable, truthful about crew count and payables, and now carries round telemetry. False enabling-tool names and inconsistent injury/capacity guidance remain material agent-facing defects.

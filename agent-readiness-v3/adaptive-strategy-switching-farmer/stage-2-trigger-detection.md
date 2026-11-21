# Stage 2 — Trigger detection

## Intended behavior

Weather, event, shock, insurance and subsidy signals must surface **in time** for a mid-season decision and name the enabling tool. Intent: `lat.md/events-markets.md#Events` / `#Supply shocks and competitors` / `#Market report rhythm`, `lat.md/information-programs.md#Programs` / `#Insurance`, and `lat.md/tools.md#Observations` (alerts, notices, deadlines, `enablingTool`).

## What works now

- **FIXED:** `NoticeObservation` now carries an `enablingTool`, derived by `noticeEnablingTool` for `AUTOMATION_EXECUTED`, `OVERDUE_ORDER`, `CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN`, and `ELEVATOR_REJECTED` (`src/farmbench/engine/observe.ts:315,340,981-990,1953-1967`). v2's "no enabling field on notices" is gone for those codes.
- **FIXED:** named deadlines now span 60 days (`NAMED_DEADLINE_HORIZON_DAYS = 60`, `src/farmbench/engine/observe.ts:49`) and project insurance sales-closing / acreage-report / premium-due dates plus the RMA Dec-10 cutoff with `enablingTool: 'report_crop_loss'` (`:947-977`). v1's invisible insurance windows are largely closed.
- **Partly corrected from v2:** staged event summaries are reachable through pull tools. `eventStage` computes `watch`/`warning`/`onset`/`active`/`resolved` from `startTick` and duration (`src/farmbench/engine/events-breadth.ts:12,64-84`), and `summarizeEventBreadth` publishes `stage`, `magnitude`, `affectedSystems`, and a statement through `get_events action=summary|stages` and `get_events_summary` (`src/farmbench/tools/registry/events.ts:22-68,75-82`). So stage lead time is not wholly dead code as v2 claimed — it exists on the pull surface.
- Work-order recovery alerts name `repair_machine`/`activate_work_order` (`src/farmbench/engine/observe.ts:655-660` per v2 verification), and `crewHint` names `hire_worker`.
- `get_climate` is a public pull tool for the active regime/history (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`).

## What is broken / missing now

- **Climate regime shifts emit nothing.** `advanceClimateState` writes the new regime and history with no notice (`src/farmbench/engine/weather.ts:554-580`), and `createClimateSystem.run` simply returns the new state (`:590-605`). `buildObservation` has no climate alert source. A text-only agent that does not poll `get_climate` receives no push signal that the regime changed — the v1/v2 finding survives for climate.
- **Event stages are pull-only.** `stageForTick`/`isEventRevealed` (`src/farmbench/engine/events.ts:303,330`) still have zero call sites; `buildObservation` admits only already-active events (`src/farmbench/engine/observe.ts:995-1011`). `watch`/`warning` stages are available only if the agent explicitly calls `get_events action=summary`. No push alert names a response tool.
- **Notices are onset/settlement records, tail-capped at 100** (`src/farmbench/engine/observe.ts:40,978-979`) with `enablingTool` mapped for only five codes (`:1953-1967`). Supply-shock, market-report and insurance notices carry no enabling tool in the observation.
- `get_observation` is intentionally suppressed in the reflection phase (`src/farmbench/runner/dispatcher.ts:494`) while other read-only/get tools remain available; a probe confirmed `PHASE_NOT_ALLOWED` for `get_observation` in reflection. This is by design (reflection is for memory), not a defect, but an agent relying solely on observation has a monitoring blind spot at day close.

## Exact fixes

1. Emit a `CLIMATE_REGIME_CHANGED` notice from `createClimateSystem.run` (`src/farmbench/engine/weather.ts:590-605`) naming `get_climate`, with `uniqueNoticeId` to avoid same-tick collisions.
2. Wire `summarizeEventBreadth` (or `stageForTick`/`isEventRevealed`) into `buildObservation.allAlerts` so `watch`/`warning` events push a named response tool before onset.
3. Add `enablingTool` entries for supply-shock, market-report and insurance notice codes in `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1953-1967`), and select notices by severity rather than a 100-item tail.

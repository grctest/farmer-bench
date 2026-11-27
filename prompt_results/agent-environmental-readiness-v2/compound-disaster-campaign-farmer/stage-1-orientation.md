# Stage 1 — Orientation (compound-disaster-campaign farmer)

**Stage question:** do `get_field_status`, `get_climate` and event reads show the scheduled campaign and its stages?

Verdict: **Partially exposed.** Campaign id, active hazard count and compound factor reach `buildObservation`, and `get_disaster_campaign` returns the full schedule; but nothing is shown unless a campaign was armed by the driver, and there is no alert pushing it to the agent.

## What works

- `get_disaster_campaign` is registered in `eventsToolEntries` (`src/farmbench/tools/registry/events.ts:145-198`, `phase:'*'`, read-only) and assembled at `src/farmbench/tools/registry.ts:125`. It returns `active`, `campaignId`, `startDay`, the full `schedule` from `compoundDisasterSchedule`, `activeStages` from `activeCompoundDisasters`, `activeHazardCount`, `compoundFactor` and `enablingTool: 'respond_to_incident'` (`:182-194`).
- `get_events` / `get_events_summary` expose staged event records with magnitudes (`events.ts:37-90,199-218`; `src/farmbench/engine/events-breadth.ts#summarizeEventBreadth`).
- `buildObservation` carries `campaignId`, `compoundFactor` and `activeHazardCount` in `externalities` (`src/farmbench/engine/observe-views.ts#eventView:923-937`), so the agent sees an active campaign without a tool call when one exists.
- `get_field_status` surfaces hail/frost damage and incident alerts with enabling tools (`src/farmbench/engine/observe-alerts.ts:833-843`).

## What is broken / missing

1. **Nothing to see by default (Critical).** `state.runConfig.activeDisasterCampaign` is set only by `startDisasterCampaign` (`src/farmbench/engine/events.ts#startDisasterCampaign:201-214`), whose sole caller is the `compound_disaster_year` lifecycle driver (`src/farmbench/runner/lifecycle-drivers.ts:692-693`). A default `farmbench run --seed 1` has no campaign, so `get_disaster_campaign` returns `{ active:false, availableCampaigns:[...] }` (events registry `:157-165`).
2. **No agent-facing arm/choose tool (Critical).** No tool accepts `campaignId`/`startDay`; `src/farmbench/tools/input-schema-fallbacks.ts` has no such keys, so a native tool-caller cannot schedule a campaign even if a handler existed.
3. **No campaign alert (Medium).** The observation carries data but there is no `campaignAlerts()` entry with a deadline/enabling tool in `src/farmbench/engine/observe-alerts.ts` (compare `incidentAlerts` in `emergency-response.ts:470-496`), so a stage can land before the agent looks.

## How to fix

- Add an `arm_disaster_campaign` tool in `src/farmbench/tools/registry/events.ts` calling `startDisasterCampaign`, with `campaignId`/`startDay` in `input-schema-fallbacks.ts`.
- Emit `campaignAlerts()` from `observe-alerts.ts` with `enablingTool: 'get_disaster_campaign'` and the next stage day.
- Optionally seed a default campaign on the opening run config for a dedicated scenario seed.

Cross-refs: [[lat.md/tool-catalog#Observation and memory]], [[lat.md/events-markets#Events]], [[lat.md/tools#Observations]].

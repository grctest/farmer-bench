# Stage 6 — Enabling tools

Persona step: does each actionable slice name the tool that can act on it before the agent decides?

## Source-verified

Actions are attached in several places:
- `Observation.opportunities` entries carry `tool`, `label`, `requires` from `visibleProfitOpportunities` (`profit-opportunities.ts#visibleProfitOpportunities:771-795`, tool validated via `validateRegisteredToolReference`);
- `Observation.alerts` entries carry `enablingTool` from `noticeEnablingTool`/`salesAlertEnablingTool` (`observe-alerts.ts:2310+`);
- `Observation.notices` entries carry `enablingTool` when their code is in `NOTICE_TOOL_BY_CODE` (`observe-views.ts:2964-2975`);
- `deadlines` entries carry `enablingTool` (e.g. `report_crop_loss` at `observe-views.ts:2959`);
- `storage`/`tmrMixing`/`coop`/`info` views carry `enablingTool`.

Missing:
- `pendingInputs` entries (stage 4) — no tool;
- `readiness.crew`/`herdCare` items — no tool;
- `capacity` — no tool;
- some notice codes (`MACHINE_GROUNDED`) lack a `NOTICE_TOOL_BY_CODE` mapping, so their message names a tool the JSON does not.

## Runtime probe (seed 1)

Opportunities included `sell_cull` with `tool:'send_to_processing'`; storage slice had `enablingTool:'store_grain'`; `pendingInputs` empty so no tool field to observe; a synthetic notice burst confirmed `MACHINE_GROUNDED` notices had no `enablingTool` while `CHAIN_WINDOW_OPEN` did (`get_lifecycle_duties`).

## What works / what is broken

- **Works**: the main decision slices (opportunities, alerts, notices with mapped codes, deadlines, storage) name registered tools.
- **Broken**: readiness, pending inputs and unmapped notice codes leave the agent to infer the next tool from prose.
- **Fix**: standardise an optional `enablingTool` on `CrewReadinessObservation`, `HerdCareObservation`, `pendingInputs` and add `MACHINE_GROUNDED: 'repair_machine'` to `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2208-2310`). Reuse `validateRegisteredToolReference` so no phantom tool is advertised.

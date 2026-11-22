# Stage 1 — Orientation

The first morning, the agent needs today's smoke index, lightning probability, the allowable spray/harvest/outdoor verdict, and enough field context to act. The generic orientation reads are healthy, but the work-window-specific surface exists only as a single opt-in tool that is off by default, absent from the text prompt's tool list, and carries no hint that it must be enabled before its reads mean anything.

## What works

- `get_field_status` is registered (`src/farmbench/tools/registry/observability.ts:90-138`, order `1.5`, phase `*`) and returns paginated field/zone soil, stand and prescription detail, including `trafficable` state. [[lat.md/tool-catalog#Observation and memory]]
- `buildObservation` publishes the compact `Observation` view — fields, capacity, work orders, notices, alerts, deadlines, cash-flow wall — and is rebuilt per round (`src/farmbench/engine/observe.ts#buildObservation`, `Observation` at `:444+`). [[lat.md/tools#Observations]]
- `manage_work_windows` is genuinely registered and reachable: `workWindowToolEntries` is spread into the canonical registry (`src/farmbench/tools/registry.ts:85,112`) and the `read` action returns `OK` through `createRun` → `createSession` → `invokeTool` (`tests/unit/engine/work-windows.test.ts:66-76`; inventory snapshot at `tests/unit/tools/registry-inventory.test.ts:268`).
- `workWindowAlerts(state)` is appended to the observation alert list (`src/farmbench/engine/observe.ts:961`), so high smoke and lightning *would* appear as `event` alerts once the seam exists. [[lat.md/weather#Work windows]]

## What is broken or missing for an AI agent

- **No window in the observation.** `Observation` (`:444+`) has no work-window or weather-verdict field, and `FieldObservation` (`:173-188`) exposes only `id`, `acres`, `trafficable`, soil water/temp, GDD, crop stage and optional soil/detail fields. The agent's default morning briefing contains no smoke or lightning signal at all.
- **The `read` result omits the raw drivers.** `tools/registry/work-windows.ts:38-54` returns `day`, `fieldId`, `windows` (status + reasons) and `alerts: workWindowAlerts(state).map(a => a.id)`. There is no `smokeIndex`, no `lightningWindow` boolean as a field, no lightning probability, and no `restartDelayHours`. The smoke number surfaces only incidentally as a `smoke:<n>` reason string when the index is ≥35 (`engine/work-windows.ts:114`); lightning only as the reason `'lightning'`.
- **Silent all-open on default runs.** No run, scenario or driver enables the seam; with no `extendedSystems.workWindow`, `assessWorkWindow` returns `open` for spray/harvest/outdoor with empty reasons (`engine/work-windows.ts:105-107,115-137`) and `workWindowAlerts` returns `[]` (`:147-148`). A test explicitly codifies this neutrality (`tests/unit/engine/work-windows.test.ts:39-45`). The agent cannot distinguish "window is fine" from "window is not tracked."
- **The enabling step is undisclosed.** The only way to populate the seam is `manage_work_windows action=enable` (`tools/registry/work-windows.ts:32-37` → `enableWorkWindows`, `engine/work-windows.ts:69-84`). Nothing in the description, observation, alerts, notices, opportunities or prompt tells the agent to call it first.
- **The tool is off the text prompt's list.** `MAX_PROMPT_TOOL_NAMES = 200` (`src/farmbench/providers/prompt.ts:144`), the priority slice (`:166-176`) does not include `manage_work_windows`, and its registry order `108.0` ranks ~303 of 398 tools — so it is cut from the `Available tools:` line (`:282`). Native tool-callers still receive the full schema, but text-only callers cannot see it.

## How to fix

- Add a `workWindow` field to `Observation` carrying `smokeIndex`, `lightningWindow`, the three `WindowAssessment`s, `restartDelayHours`, and `enabled: boolean`; add the same verdict (or an alert-id) to `FieldObservation` so `get_field_status` answers "can I work this field today?" (`engine/observe.ts:444+,173-188`).
- Make an unenabled seam visible as a non-neutral state: emit an alert with `enablingTool: 'manage_work_windows'` and `action: 'enable'` so the agent is told to opt in (`tools/registry/work-windows.ts:32-37`, `engine/work-windows.ts:69-84`).
- Return the raw flags from the `read` action, not just derived statuses (`tools/registry/work-windows.ts:44-54`), including a numeric lightning probability (currently only the constant `LIGHTNING_BASE_PROBABILITY` at `engine/work-windows.ts:15` and the seasonal multiplier at `:52` exist).
- Add `manage_work_windows` to the prompt priority names (`src/farmbench/providers/prompt.ts:EXPANSION_TOOL_NAMES` / `visibleToolNames`), or raise the name cap so a 398-tool surface is not truncated to 200.

## Evidence

Source-verified: `engine/observe.ts:157,173-188,444+,961`; `engine/work-windows.ts:13,15,45-65,69-84,105-137,141-172`; `tools/registry/work-windows.ts:18-61`; `tools/registry/observability.ts:90-138`; `tools/registry.ts:85,112`; `tools/input-schema-fallbacks.json` (`tools.manage_work_windows = ["action","fieldId","field_id"]`); `providers/prompt.ts:144,166-176,282`; `tests/unit/engine/work-windows.test.ts:39-45,66-76`. Runtime dispatcher probe unavailable (environment EIO), see folder README.

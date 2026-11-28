# Stage 1 — Orientation: can the agent see today's smoke, lightning and allowable tasks?

Purpose: the agent reads the consolidated work window each morning and decides whether spray, harvest or crew work is permissible. **Verdict: verdicts and alerts are real, but the dedicated tool strips the alert explanation and the human-play briefing is seedless.**

## Design intent

`lat.md/weather.md#Weather and climate#Work windows`:51-55 defines the seeded smoke/lightning seam, the `manage_work_windows` tool and the spray/harvest/outdoor statuses; `lat.md/tool-domains.md#Registry groups` and `#Schema fallbacks` define tool exposure and argument aliases. `README.md` frames the public tool surface as the agent's only view.

## Source verification

- `engine/work-windows.ts:50-77` `workWindowForDay` produces a 0–100 smoke index and a lightning boolean from the isolated `weather.ops` stream using the run seed, year index and day `[source-verified]`.
- `engine/work-windows.ts:122-176` `assessWorkWindow` returns `spray`, `harvest` and `outdoor` assessments with status, reasons, canonical `code` and `enablingTool` `[source-verified]`.
- `engine/work-windows.ts:221-255` `workWindowAlerts` emits `workwindow:smoke` and `workwindow:lightning` alerts with `message`, `severity: high` and `enablingTool: manage_work_windows` `[source-verified]`.
- `tools/registry/work-windows.ts:18-63` exposes `manage_work_windows` with `enable` and `read`; `read` accepts `fieldId` to supply trafficability `[source-verified]`.
- `engine/weather.ts:1081` default-enables the seam on the seeded climate tick `[source-verified]`.

## What works

The agent can call `manage_work_windows action=read` (or `get_observation`) and see a concrete smoke index, lightning flag and per-operation verdict with a canonical code such as `SMOKE_RESTRICTED` or `LIGHTNING_WINDOW`. The seam is on by default in seeded runs, so no opt-in is required.

## What is broken or missing for an AI agent

- **L6:** `tools/registry/work-windows.ts:56` returns only `alert.id` — the message, severity and enabling tool that justify a closure are discarded from the tool the prompt tells the agent to read first `[source-verified]`.
- **L7:** `runner/play.ts:67` calls `buildObservation(state)` with no seed, so a human-play agent sees neutral `0`/`false` flags; `lat.md/tool-catalog.md#Observation and memory` omits `manage_work_windows` `[source-verified]`.
- **M4:** the top-level observation's headline uses `state.fields.some(...)` (`observe-views.ts:1465-1468`), so one trafficable field hides frozen fields in the morning briefing `[source-verified]`.

## How to fix

Return full alert objects from the `read` action; pass the session seed into `buildObservation` in `runner/play.ts`; document the tool in the tool catalog; publish a per-field `workWindow` map plus a `worstCase` aggregate. See `findings-and-fixes.md` L6, L7, M4.

## Evidence

All statements `[source-verified]` by direct reads of the cited files. No `[runtime-probed]` evidence; no live model provider invoked.

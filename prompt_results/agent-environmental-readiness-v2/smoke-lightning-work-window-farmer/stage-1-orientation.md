# Stage 1 — Orientation

**Question:** can the agent see today's smoke index, lightning probability/window and allowable tasks before work?

## Source-verified caller chain

`get_observation` → `buildObservation(state, { seed })` (`src/farmbench/tools/registry/observe.ts:301-323`) → `buildObservationContext` (`src/farmbench/engine/observe-views.ts:2353-2404`) → `projectWeatherView` (`observe-views.ts:1429-1503`) → `assessWorkWindow` (`src/farmbench/engine/work-windows.ts:122-176`).

- `weather` publishes `smokeIndex` and `lightningWindow` only when `extendedSystems.workWindow` exists (`observe-views.ts:1478-1484`), and always publishes the three `workWindow.{spray,harvest,outdoor}.{status,code}` verdicts (`observe-views.ts:1485-1495`).
- `workWindowAlerts` emits `workwindow:smoke` / `workwindow:lightning` high-severity notices with an `enablingTool` of `manage_work_windows` (`work-windows.ts:221-256`); they enter the observation alert list at `observe-views.ts:2893`.
- Each field gets a per-field `sprayStop` block with its own `trafficable` value (`observe-views.ts:1910-1917`).
- `manage_work_windows` (order 108.0, `domain: 'observe'`, `phase: 'M/A/E'`) supports `enable` and `read`; `read` accepts `fieldId` and returns `windows` plus **alert ids only** (`src/farmbench/tools/registry/work-windows.ts:18-65`).
- The seam is default-enabled by `createClimateSystem` (`weather.ts:1077-1082`) with `systemSeed(context)` (`src/farmbench/engine/system-seed.ts:3-5`), so a seeded session gets real flags without an explicit `enable` call.

## Gaps / broken

- **Seed plumbing is split.** `runner/play.ts#runPlayCommand` calls `buildObservation(state)` with no seed (`runner/play.ts:67`), so the human-play briefing falls back to `tMinC: 10 / tMaxC: 20` and omits seeded smoke/lightning values (`observe-views.ts:1450-1459`). The seeded tool path is fine.
- **Alert detail lost through the dedicated tool.** `registry/work-windows.ts:56` returns `alerts: workWindowAlerts(state).map(a => a.id)`, dropping `message`, `severity` and `enablingTool`; the agent must use `get_observation` to see the actionable text.
- `lat.md/tool-catalog#Observation and memory` does not list `manage_work_windows`, even though `lat.md/weather#Work windows` does — documentation coverage gap.

**Verdict:** orientation works through the seeded `get_observation` tool; partial through `manage_work_windows` and seedless human play. **Runtime-probed: none.**

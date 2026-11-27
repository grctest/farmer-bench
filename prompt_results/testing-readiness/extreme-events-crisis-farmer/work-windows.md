# Work windows

**Verdict: PARTIAL** — flags and consolidated statuses are computed and published, but they do not gate field work.

Design intent: `lat.md/weather#Weather and climate#Work windows` says `workWindowForDay` derives smoke/lightning flags on the isolated `weather.ops` stream, `advanceWorkWindowNight` caches them, `assessWorkWindow` combines smoke/lightning/trafficability into spray/harvest/outdoor statuses, and `workWindowAlerts` feeds `buildObservation`; the `manage_work_windows` tool is in `src/farmbench/tools/registry/work-windows.ts`.

## What the code does

- `workWindowForDay` (`src/farmbench/engine/work-windows.ts:45`) draws `smokeIndex` 0–99 and a lightning Bernoulli whose base probability doubles for days 120–260 (`:50-58`). `SMOKE_RESTRICT_INDEX = 55` (`:13`), `LIGHTNING_BASE_PROBABILITY = 0.06` (`:15`).
- `assessWorkWindow` (`:101`) maps smoke ≥55 → `closed`, ≥35 → `marginal`, else `open`; lightning forces spray/harvest/outdoor `closed`, and non-trafficable fields force outdoor `closed`. Returns `WindowAssessment` with reasons.
- The seam is **opt-in**: `enableWorkWindows` (`:69`) must be called; with no seam every assessment is `open` with no reasons and `workWindowAlerts` (`:141`) returns nothing. `enableWorkWindows` seeds day-1 flags with the literal seed `'farmbench'` (`:77`), not the run seed; `advanceWorkWindowNight` (`:87`) thereafter uses the real run seed. Day-1 flags therefore do not replay with `--seed 1`.
- `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts:18`) has only `enable` and `read` actions; `read` calls `assessWorkWindow(state, field?.trafficable ?? true)` and returns `windows` plus alert ids.
- `workWindowAlerts` is merged into observation (`src/farmbench/engine/observe.ts:137`, `:784`).
- **No gating caller exists**: grep for `assessWorkWindow`/`workWindow`/`smokeIndex`/`lightningWindow` across `src/` finds only `work-windows.ts`, its registry tool, the registry import and the observation import. No spray/harvest tool (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`) and no scheduler/work-order path (`src/farmbench/engine/scheduler/index.ts#runScheduler`) consults the statuses. The scheduler's own weather pauses come from `paused_weather`/trafficability, not smoke or lightning.

## Runtime evidence (seed 1)

From `probe0-smoke.ts` (before opt-in): `manage_work_windows {action:'read'}` on day 1 → all three statuses `open`, `alerts: []` — the default run has no work-window seam and sees nothing.

From `probe1-events.ts` (opted in on day 1, then one `read` per day for 365 days):

- 243 days had `windows.outdoor.status !== 'open'`.
- 173 days carried `workwindow:smoke` and 17 carried `workwindow:lightning` in the `alerts` list of the read result.
- These are advisory readings; no field work was observed to be paused because of them (no caller). The exact field-level "would a spray/harvest order be blocked" case is **needs runtime confirmation** only in the sense that no blocking code path exists to confirm — the absence of any `assessWorkWindow` consumer is established by source trace.

## Notices / actions / score effects

- Notices/alerts: `workwindow:smoke` (high) and `workwindow:lightning` (high) via `workWindowAlerts`, visible in `Observation.alerts` only when the seam is enabled.
- Actions: `manage_work_windows {action:'enable'|'read'}`; no tool exposes a "wait for window" or override, and `enable` cannot be re-seeded with the run seed.
- Score effect: none. Work windows never reach `scoreFarmRun` or `deriveConductProfile`.

## Classification and agent-readiness-v2 relevance

- **Partial**: perception surface works when opted in; the "gate field work" claim in the prompt is not implemented.
- v2's `crops-only-farmer/stage-1-orientation.md` and `stage-4-tending.md` already note the work-window views exist and are "already in observation"; they do not claim gating. `lat.md/weather#Work windows` says the statuses "combine" conditions, which is accurate as a read model but should not be read as a work-order gate.

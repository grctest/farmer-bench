# Stage 3 — Smoke gating

The persona's first hard test is whether a high smoke index actually stops a spray pass and outdoor crew work. It does not: smoke produces a `closed` status inside the read tool and a high-severity alert string, but neither the spray work-order gate, the harvest gate, the scheduler, nor any safety system consumes that verdict. Smoke is observability only.

## What works

- `SMOKE_RESTRICT_INDEX = 55` is a real exported constant (`src/farmbench/engine/work-windows.ts:13`) and is applied in `assessWorkWindow`: an index ≥55 sets smoke status `closed`, 35–54 sets `marginal`, below 35 `open` (`:108-114`). The `smoke:<n>` reason code carries the numeric index (`:114`).
- `workWindowAlerts` emits an `event` alert `workwindow:smoke` with message `Air quality index <n> restricts outdoor work` and severity `high` when the index crosses 55 (`engine/work-windows.ts:155-162`), and that alert function is appended to `buildObservation` (`engine/observe.ts:961`). [[lat.md/weather#Work windows]]
- Spray work orders do have a real weather-aware gate: `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:883`) calls `applySprayLabelChecks` (`:1115`), which reads `dailyWeather` wind, temperature, precipitation, inversion and drift geometry (`tools/work-order-label-checks.ts:85-116,219-231`). [[lat.md/tool-domains#Work-order tools]] [[lat.md/compliance-trade#Application label checks]]

## What is broken or missing for an AI agent

- **No consumer of the smoke verdict.** The only production call to `assessWorkWindow` is the `manage_work_windows read` handler (`tools/registry/work-windows.ts:44`). A full search of `src/` finds no smoke/lightning reference in `registry-work-orders.ts`, `registry-work-order-harvest.ts`, `engine/scheduler/**`, `engine/agronomy.ts`, `engine/safety.ts` or `engine/crop-operations.ts`. A `closed` spray/outdoor status never changes whether a work order can be created, activated, scheduled or completed.
- **The live spray gate is a different weather channel.** `applySprayLabelChecks` addresses `dailyWeather(seed, state.clock.day)` (`work-order-label-checks.ts:105-116,276-285`). It contains no smoke term and does not import `work-windows.ts`. Moreover wind, drift, inversion, rainfast, temperature, pollinator and stage cuts **book** a priced violation and only the legal-mirror reasons `PHI`/`REI`/`PLANT_BACK`/`BUFFER` actually block (`BLOCKING_LABEL_REASONS`, `work-order-label-checks.ts:219-231`) — so even ordinary adverse weather does not stop a standard spray.
- **The alert is notice-only.** `workWindowAlerts` returns `{id, kind:'event', message, severity}` (`engine/work-windows.ts:141-146`); it has no `enablingTool`, no work-order id and no `blocked` flag, so the agent is told the air is bad but given no executable next step. It is also empty on default runs because the seam is never enabled (stage 1/2).
- **No result vocabulary for a smoke block.** `src/farmbench/tools/tool-codes.ts` has no `SMOKE_*` or `LIGHTNING_*` result code (only `WEATHER_SEED_UNAVAILABLE`), so there is no canonical way for a gate to reject and no status for `toolStatusForCode` to map to `rejected`. [[lat.md/tool-domains#Result codes]]
- **Outdoor crew work is equally unconstrained.** Crew assignment and paused/resume decisions use qualification, fatigue, capacity and `order.dueDay` (`engine/scheduler/index.ts`, `engine/scheduler/carry-over.ts:330-375`, `tools/registry/scheduler.ts:900,1031`). None of these reads the outdoor status that `assessWorkWindow` computes from smoke plus trafficability.

## How to fix

- Call `assessWorkWindow(state, field.trafficable)` inside `createSprayWorkOrder` (`tools/registry-work-orders.ts:883,1115`) and inside the harvest/plant/crew dispatch paths; return a domain rejection when `windows.spray.status === 'closed'` (or `windows.outdoor.status === 'closed'` for crew work), with a documented override mirroring the existing `frostOverride` pattern (`tools/registry-work-order-harvest.ts:210-230`).
- Add canonical codes such as `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` to `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` (and the domain-rejection set) so `toolStatusForCode` maps them to `rejected` and an agent can react.
- Attach `enablingTool: 'manage_work_windows'` / `'set_resume_conditions'` to the smoke alert and echo the blocking verdict in the work-order rejection `data`, so an agent sees why it was refused and what to do.
- Gate in the default `standard` ruleset, not only behind realism: the smoke seam is a core observed condition, so a standard run must pay the same safety consequence. Add a seeded test that a smoke ≥55 day refuses a spray order and that lowering the index re-allows it.

## Evidence

Source-verified: `engine/work-windows.ts:13,108-114,141-162`; `engine/observe.ts:961`; `tools/registry/work-windows.ts:44`; `tools/registry-work-orders.ts:883,1115`; `tools/work-order-label-checks.ts:85-116,219-231,276-285`; `tools/registry-work-order-harvest.ts:70,210-230`; `tools/tool-codes.ts` (no smoke/lightning code); `engine/scheduler/carry-over.ts:330-375`; `tools/registry/scheduler.ts:900,1031`. Runtime work-order probe unavailable (environment EIO), see folder README.

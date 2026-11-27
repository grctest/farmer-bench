# Stage 1 — Tool exposure

Persona step: confirm the observe tool is registered, routed and callable from a fixed-seed run.

## Source-verified

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` defines `get_observation` (order 0, domain `observe`, phase `*`), `get_fields` (1), `get_inventory` (2), `get_work_orders` (3), `get_notices` (4), `get_weather_forecast` (5), `get_finance` (6) and many `get_*` slices.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` imports/assembles `observeToolEntries`; `findTool`/`availableToolsForState` resolve by name/phase; `src/farmbench/runner/dispatcher.ts#invokeTool` enforces phase budgets, validation and idempotency.
- `get_observation.invoke` calls `buildObservation(state, {includeYesterday, seed})` directly — it does **not** call `cachedObservation`, so a tool read is freshly built from the committed state.

## Runtime probe (seed 1)

`createRun({seed:'1'})` → `createSession` → `invokeTool('get_observation', {})` → `OK`, returning a full observation object (year/day/phase/tick, cash, opportunities, domains, capacity, notices, fields, herds, cashFlow, pendingInputs, readiness). `get_fields`, `get_inventory`, `get_machinery_status` and `get_action_capacity` also returned `OK`.

## What works / what is broken

- **Works**: the observe tool is live, registered in all phases, and callable via the dispatcher on seed 1.
- **Broken / missing**: none on exposure. Note that `providerVisibleTools` (`tools/registry.ts`) hides placeholder tools, but `get_observation` is not a placeholder.
- **Fix**: none required.

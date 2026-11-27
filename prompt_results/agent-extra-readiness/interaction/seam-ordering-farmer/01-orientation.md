# Stage 1 — Orientation

Persona step: before and after each tick the agent reads the observation and `get_fields` to learn whether ground is trafficable and fields are ready.

## Source-verified exposure

- `get_observation` is registered in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 0, phase `*`), calls `buildObservation(state, …)` directly, and is routed by `TOOL_REGISTRY` in `src/farmbench/tools/registry.ts`. `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) emits `fields`, `domains`, `capacity`, `workOrders`, `notices`, `noticeCount`, `pendingInputs`, `cashFlow` and `readiness`.
- `get_fields` (same registry, order 1) publishes `trafficable`, `soil.waterMm`, `soil.temperatureC`, `gddAccrued` and visible crop stage — so the cross-system state *is* agent-visible. Described in `lat.md/simulation.md#Tick ordering` and `lat.md/tools.md#Observations`.
- Producer write and consumer read are both on `FarmState.fields[].trafficable` (see `04` and `05`), so the field is the seam the agent observes.

## Runtime probe (fixed seed 1)

`createRun({seed:'1'})` → `createSession` → `invokeTool('get_fields')`: `F-001` reported `trafficable: true, waterMm: 140`. After three `end_phase` calls the same tool reported `trafficable: true, waterMm: 138.7`. `get_observation` reported `domains: [farm, livestock, machinery, storage]`, `noticeCount: 0`, `pendingInputs: 0`, `cashFlow.payableCents: 54000`, `opportunities: 8`.

## What works / what is broken

- **Works**: orientation exposes trafficability and field readiness through two independent public tools; no hidden-state dependency for the agent's decision.
- **Broken / missing**: the observation shows the value *as last written*, with no phase stamp saying which system produced it. Because producer and consumer are in the same tick but in the wrong order (stage 2), an agent cannot tell that the scheduler acted on a value the observation has already superseded.
- **Fix**: add `trafficableSourceTick`/`trafficableAsOf` to `FieldObservation` in `src/farmbench/engine/observe.ts#FieldObservation` so `buildObservation` discloses which tick's agronomy pass computed the value; keep the JSON additive to preserve standard hashes where possible (or gate behind an option).

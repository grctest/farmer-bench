# Stage 1 — Orientation

## Question

Does the agent see the cross-system state (trafficability, field readiness) it relies on before and after a tick, and can it tell which value the scheduler consumed?

## Intended contract (docs)

`lat.md/tools.md#Observations:21-25` says `buildObservation` projects fields, work orders, alerts, deadlines, and readiness into one view; `lat.md/agent-readiness.md:95` states that `observabilityToolEntries` reads trafficability and `buildObservation` publishes `pendingInputs` through `--seed 1` `createRun → createSession → invokeTool`. `lat.md/weather.md:35` says `assessWorkWindow` combines smoke, lightning and field trafficability. `lat.md/scheduler.md#Scheduling loop:31-35` says the scheduler enforces qualification and pauses work, but never states that its trafficability input is a value produced earlier in the same tick.

## What works

- `src/farmbench/engine/observe.ts#buildObservation:667` is live with 30 keys in a fresh `createRun({seed:'1'})`; `fields[0]` carries `trafficable: true` (`observe.ts:676`). Live callers: `src/farmbench/tools/registry/observe.ts#observeToolEntries:260` (`get_observation`), `src/farmbench/runner/play.ts:67`, `src/farmbench/runner/delegation.ts:126`, `src/farmbench/validity/performance.ts:169`.
- Dispatcher probe: `invokeTool(session,'get_observation',{})` → `ok:true`, 39 data keys. `get_fields` (`registry/observe.ts:278`) and `get_field_status` (`registry/observability.ts:94`) both returned `ok:true` with `trafficable` present.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376` / `#toolArgSchema:555` are live through `src/farmbench/tools/registry.ts:238,243,338,342`, matching `lat.md/tool-domains.md#Schema fallbacks:31-35`; enabling tool arguments are exposed.
- `endPhase(run)` advanced the clock morning→afternoon (tick 0→1) in the probe, so observation and tick advancement are reachable through the public surface.

## What is broken or missing for an AI agent

- **Only the producer's latest value is visible, never the consumer's input.** After `endPhase`, observation shows the value agronomy wrote at the end of the tick, while the scheduler already acted on the value that existed at tick entry. There is no `trafficableAtSchedulerTick`, no notice, and no field-history stamp that would let an agent explain why a work order progressed or paused.
- No read-only tool advertises the producer→consumer dependency itself: the agent can query `get_fields`/`get_field_status` but is given nothing that says "scheduler reads this value at `end_phase`, before you can act on what you just saw."
- `get_field` is not a tool (`UNKNOWN_TOOL` in a probe) — the correct names are `get_fields` and `get_field_status`; that is a probe-naming correction, not a product defect.

## Fix

1. Stamp the trafficability vintage used by `runScheduler` onto the work order / a bounded notice (e.g. `sawTrafficableAtTick`, `trafficableAtDispatch`) and project it into `buildObservation`'s `workOrders` view.
2. After the order fix in [stage 2](02-canonical-order.md), add a short line to `src/farmbench/tools/registry/observe.ts#get_fields` description stating that the value is the latest committed (post-tick) value consumed by the next tick's scheduler.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667,676`; `src/farmbench/tools/registry/observe.ts:260,278`; `src/farmbench/tools/registry/observability.ts:94,161`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376`; `src/farmbench/tools/registry.ts:238`; probes `probe-seam.ts.out.orientation/dispatcher`, `probe-tools.ts.out`; `lat.md/tools.md#Observations:19-25`, `lat.md/agent-readiness.md:95`.

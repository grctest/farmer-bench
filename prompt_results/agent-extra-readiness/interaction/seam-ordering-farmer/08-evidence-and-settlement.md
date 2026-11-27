# Stage 8 — Evidence and settlement

Persona step: decide whether a fixed-seed year produces observable evidence that producers precede consumers, or whether ordering is cosmetic.

## Observed evidence

**Runtime-probed (seed 1, Node 26 type-stripping + Bun I/O shim; no Bun binary available):**
- `CANONICAL_SYSTEM_ORDER` printed as `clock,climate,events,scheduler,agronomy,livestock,apiary,aquaculture,machinery,labor,markets,supplyShocks,competitors,finance,scoring,observation` — scheduler index 3, agronomy index 4.
- `createRun({seed:'1'})` opening clock `{yearIndex:0, day:1, phase:'morning', ticks:0}`; `get_fields` reported `F-001 trafficable:true, waterMm:140`; after three `end_phase` calls, `trafficable:true, waterMm:138.7`.
- `get_observation` after the transitions reported `phase:'morning'`, `noticeCount:6`, visible notices 6, `domains:[farm,livestock,machinery,storage]`.

**Source-verified:**
- Producer write: `agronomy.ts#createAgronomySystem:1058`.
- Consumer reads: `scheduler/index.ts#runScheduler:827,1072,1432,1490`.
- Order enforcement: `tick.ts#runTick:99-101`, `tick.ts#validateSystemOrder:130-149`.
- Agent visibility: `tools/registry/observe.ts#observeToolEntries` (`get_fields`, `get_observation`).

## Settlement assessment

The ordering is **not cosmetic in its effects** — it changes which tick's trafficability gates real work orders and real pauses (`pauseWorkOrder` at `scheduler/index.ts:832-840`, with `paused_weather` status and an enabling notice). It is **cosmetic with respect to the stated guarantee**: no state, notice, ledger entry or observation discloses that the consumer used a prior-tick value, so a fixed-seed year looks healthy while the seam is violated. A 365-day probe would show ordinary pauses/resumes without attributing them to the lag.

## Fix

1. Make the consumer compute fresh trafficability via the shared helper (stages 4–5), so a work order paused/resumed reflects the current tick's soil truth.
2. Add `trafficableAsOfTick` to `FieldObservation` (`observe.ts`) so the agent can audit freshness after settlement.
3. In `lat.md/simulation.md#Tick ordering`, either state the one-tick lag explicitly or document the helper-based fix; do not leave "producer-before-consumer" implied.

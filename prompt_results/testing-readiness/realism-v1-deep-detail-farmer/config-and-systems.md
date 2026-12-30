# Configuration and simulation systems

Covers prompt sections 1 (configuration), 5 (night-tick systems/order) and the tick-ordering part of 7 (comparability).

## Configuration (`realism_v1` single mode)

| Check | Evidence | Result |
|---|---|---|
| `SPATIAL_DEFAULTS` is `{cellM:1, zonesEnabled:true, gridEnabled:true}` | `source-verified`, [run-config.ts](../../../src/farmbench/engine/run-config.ts#L85) | pass |
| `resolveSpatialConfig()` returns the defaults | `runtime-probed` | pass |
| Invalid cell sizes rejected (`3`) | `runtime-probed` (RangeError) | pass |
| `resolveLivestockDetail()` defaults to `individual`; accepts `herd`/`cohort` | `source-verified` + `runtime-probed`; [run-config.ts](../../../src/farmbench/engine/run-config.ts#L131) | pass |
| Invalid livestock detail rejected by `resolveLivestockDetail` | `runtime-probed` (RangeError) | pass |
| `resolveRunConfig` always stamps `rulesetId: 'realism_v1'` | `source-verified`; [run-config.ts](../../../src/farmbench/engine/run-config.ts#L205) | pass |
| `resolveLivestockDetail` is called by `resolveRunConfig` | `source-verified` | **fail** — line 238 hardcodes `{ detail: 'individual' }`; `selection.livestockDetail` is ignored and invalid values are never validated (`runtime-probed` with `createRun({livestockDetail:'bogus'})`). |
| Spatial `zonesEnabled`/`gridEnabled` overrides are meaningful | `source-verified` + `runtime-probed` | **fail** — overrides are accepted and stamped, but no engine path reads either flag; `gridTickEnabled` only checks `gridRef` + `zones` ([grid-tick.ts](../../../src/farmbench/engine/spatial/grid-tick.ts#L612)). |

Design references: [architecture.md](../../../lat.md/architecture.md#rulesets-and-comparability), [design-decisions.md](../../../lat.md/design-decisions.md#realism-behind-data-presence), [spatial-realism.md](../../../lat.md/spatial-realism.md).

## Canonical system order and divergence guard

- `CANONICAL_SYSTEM_ORDER` is the 16-slot frozen sequence (`clock → climate → events → scheduler → agronomy → livestock → apiary → aquaculture → machinery → labor → markets → supplyShocks → competitors → finance → scoring → observation`): [tick.ts](../../../src/farmbench/engine/tick.ts#L26).
- `runTick` advances the clock, validates order/duplicates, runs the systems, runs summary invariants, and then full invariants by default: [tick.ts](../../../src/farmbench/engine/tick.ts#L83).
- When `expected` is supplied, `assertSameSystemSet` rejects missing or extra system names with a `TypeError`; `endPhase` always supplies `standardSystemNames(...)` for the default run: [facade.ts](../../../src/farmbench/engine/facade.ts#L333), [systems.ts](../../../src/farmbench/engine/systems.ts#L210).
- Caveat: a direct `runTick(state, systems)` call that omits `expected` only gets order validation, not completeness validation. All default facade/session runs supply `expected`.

## Night-tick placement

`applyGridTickToState` is the tail of the agronomy system (`createAgronomySystem().run`), which sits immediately before `livestock` in canonical order: [agronomy.ts](../../../src/farmbench/engine/agronomy.ts#L2467). Individual/cohort detail advancement (`advanceHerdDetail`) runs inside the livestock Night path: [livestock-detail-tick.ts](../../../src/farmbench/engine/livestock-detail-tick.ts#L219), [livestock.ts](../../../src/farmbench/engine/livestock.ts#L592).

## Status

- Outcome: **conditional pass** for configuration/tick mechanics; see findings F3 (`livestockDetail` ignored), F4 (dead spatial flags) and F7 (optional `expected` guard).

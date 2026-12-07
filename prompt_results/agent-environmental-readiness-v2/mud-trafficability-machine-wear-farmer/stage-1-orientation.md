# Stage 1 — Orientation (`get_field_status`, `get_machinery_status`)

The agent must see soil moisture, frozen state and trafficability.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Field status fields | `trafficable`, with `trafficableSourceTick`/`trafficableAsOf` in observation | `src/farmbench/engine/observe.ts:808-812,3308-3309` |
| Field status tool | Projects `trafficable` | `src/farmbench/tools/registry/observability.ts:550` |
| Machinery status | Condition, mud hours, weather wear delta, freezing | `src/farmbench/tools/registry/machinery.ts:688-768` |
| Soil moisture/frozen | Derived from `SoilState` (waterMm, fieldCapacityMm, temperatureC) | `src/farmbench/engine/soil.ts:464-474` |
| Work-window readout | `assessWorkWindow` combines smoke/lightning/trafficability | `src/farmbench/engine/work-windows.ts:189-297` |
| Ledger/NAV | None (read-only) | |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `get_field_status`, `get_machinery_status`, `manage_work_windows` (read).
- **Registration/availability:** all registered standard tools.
- **Handler:** project persisted field/machine state.
- **Engine mutation:** none.
- **Scheduler/Night caller:** agronomy writes `field.trafficable` each tick (`src/farmbench/engine/agronomy.ts:1412-1416`).
- **Persisted state/invariants:** `FieldState.trafficable` is required (`src/farmbench/engine/state/field-state.ts:47`).
- **Observation/alert:** expose the cached boolean and its source tick.
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/engine/observe.ts:808-812`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** Soil wetness, frozen state and the resulting trafficability are observable, and the agent can see when the cached value was last written.

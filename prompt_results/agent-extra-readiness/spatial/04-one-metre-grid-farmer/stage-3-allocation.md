# Stage 3: Allocation

Drive `allocFieldGrid`: are rasters really allocated per layer, or only described as a no-op helper?

Verdict: **Functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `allocFieldGrid` (`layers.ts:101`). |
| Reachable | Yes | `ensureFieldGrid` (`grid-tick.ts:454`). |
| Executed | Yes | Each tick; cached after first allocation. |
| Effective | Yes | One `Float32Array` per layer plus weights, accumulators and `qDay` (`layers.ts:109-132`). |
| Observable/recoverable | Yes | `get_grid_status` memory estimate and `cellM`. |
| Settled/durable | Yes | Grid world store; snapshots (`grid-tick.ts:1359-1600`). |
| Repeatable/economical | Yes | Allocates only when seed/LOD/geometry changes (`grid-tick.ts:445-453`). |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: exported allocator.
- Handler: allocates `LAYER_NAMES` (18) + `QUALITY_CHANNELS` (6) running accumulators + weights + `qDay` (`layers.ts:40-59`, `109-132`).
- Engine mutation: fills seeded soil values and `qDay = 1`.
- Scheduler/Night caller: `applyGridTickToState`.
- Persisted state/invariants: `FieldGrid` (`layers.ts:87-98`).
- Observation/alert: memory estimate via `gridMemoryMBForEstimate`.
- Ledger/NAV: none.
- Source symbol: `spatial/layers.ts#allocFieldGrid`.
- Evidence class: source-verified.

Allocation is real, not a no-op. `seedSoils` then perturbs N and moisture per cell (`layers.ts:141-163`).

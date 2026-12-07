# Stage 2: Seeded cell delta

Drive `cellDelta` twice at the same seed and day: are the precip/temp/hail deltas identical?

Verdict: **Functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `cellDelta` (`weather-field.ts:188`). |
| Reachable | Yes | `grid-tick.ts:686`. |
| Executed | Yes | Per dirty cell. |
| Effective | Yes | Returns `tempDeltaC`, `precipFactor`, `hailSwath01`, `driftExposure01`. |
| Observable/recoverable | No | Not surfaced to the agent. |
| Settled/durable | Yes | Consumed by moisture and quality accumulators. |
| Repeatable/economical | Yes | Pure seeded draws. |

## Per-stage trace

- Tool/schema: none (engine internal).
- Registration/availability: exported helper.
- Handler: draws `uniform(seed, 'weather', day, chunkKey/phase, salt)` (`weather-field.ts:226-286`).
- Engine mutation: caller writes moisture/running channels.
- Scheduler/Night caller: `updateDirtyChunks`.
- Persisted state/invariants: RNG key is `(stream, day, phase, index)` with phase `grid/<field>/chunk/<chunk>` (`grid.ts:146-167`).
- Observation/alert: none.
- Ledger/NAV: indirect via quality.
- Source symbol: `spatial/weather-field.ts#cellDelta`.
- Evidence class: source-verified.

Determinism follows from stateless hashed draws (`core/rng.ts#uniform`) and chunk-sorted iteration; two calls with identical arguments return identical values. This is a source proof, not a runtime probe.

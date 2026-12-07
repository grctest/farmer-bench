# Stage 7: Crop and spray outcome

Do per-cell values reach crop development/yield and any spray outcome, and does `driftExposure01` have any consumer at all?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | n/a | Internal. |
| Reachable | Yes | `grid-tick.ts:788`, `:826`. |
| Executed | Yes | `driftExposure01` is read by `sprayDepositCell`. |
| Effective | No | `sprayDeposit` starts at 0 and no tool ever writes it; the tick only feeds back its own value (`:783-794`). |
| Observable/recoverable | No | No readout. |
| Settled/durable | No | Drift has no settled effect. |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- Tool/schema: none for drift.
- Registration/availability: `sprayDepositCell` (`kernels.ts:201`).
- Handler: `driftRetention: 1 - delta.driftExposure01` (`grid-tick.ts:788`).
- Engine mutation: `layers.sprayDeposit[cellIndex] = spray.deposit` (`:790`).
- Scheduler/Night caller: `updateDirtyChunks`.
- Persisted state/invariants: `sprayDeposit` layer.
- Observation/alert: none.
- Ledger/NAV: none.
- Source symbol: `spatial/weather-field.ts#CellWeatherDelta.driftExposure01`, `spatial/kernels.ts#sprayDepositCell`.
- Evidence class: source-verified.

`driftExposure01` does have a consumer, contrary to the prompt. But the consumer is inert: the only writer of `layers.sprayDeposit` is the tick itself (`:790`) plus the reserved-kernel patch (`:866`), both starting from the initial zero. A spray tool writes zone `sprayDamage`, not this raster. So drift cannot change any spray decision today.

Crop yield: per-cell quality reaches harvest through `gridQualityFactorFor` (`crop-completion-harvest.ts:426`). Crop development timing does not use per-cell temperature.

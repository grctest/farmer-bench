# Stage 7: Damage settlement

Does a burned or spray-damaged cell reduce `qDayRollup` quality, yield or NAV in the same seeded run?

Verdict: **Functional (source-verified), not runtime-probed.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Quality is read through `gridQualityFactorFor` (`grid-tick.ts:230`). |
| Reachable | Yes | Callers in crop completion/harvest and zone NAV. |
| Executed | Yes | `crop-completion.ts:1415`; `crop-completion-harvest.ts:426`; `zone-nav.ts:38-68`. |
| Effective | Yes | Multiplies harvest quality and yield and zone valuation. |
| Observable/recoverable | Partial | Reflected in yield/NAV results; no per-cell readout. |
| Settled/durable | Yes | `gridQuality` is persisted on state (`grid-tick.ts:208-217`, `1274-1276`). |
| Repeatable/economical | Yes | Deterministic seeded tick. |

## Per-stage trace

- Tool/schema: harvest / valuation reads.
- Registration/availability: `gridQuality` optional extended seam.
- Handler: `gridQualityFactorFor(state, field.id)` (`crop-completion-harvest.ts:426`).
- Engine mutation: harvest stand quality scaled by factor (`crop-completion-harvest.ts:427-442`).
- Scheduler/Night caller: Night close writes `qDayByZone`/`qDay`.
- Persisted state/invariants: `GridQualityField` (`grid-tick.ts:199-206`).
- Observation/alert: `get_grid_status` `fieldQDay`/`qDayByZone`.
- Ledger/NAV: `zoneCropValues` multiplies zone stand value by `qDayByZone` (`zone-nav.ts:54-68`).
- Source symbol: `spatial/grid-tick.ts#gridQualityFactorFor`, `realism/zone-nav.ts#zoneCropValues`.
- Evidence class: source-verified; no dispatcher probe run.

Settlement is real: a low seeded `qDay` does reduce realized yield and NAV. The gap is causal: the burn that produces it cannot be produced by the agent's application.

# Stage 4: Partial coverage

Verify `workedFraction` is used so an unworked cell contributes zero burn rather than lowering the mean burn of worked cells.

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `coverage.ts#workedFraction` (`coverage.ts:163`); `coverageCappedRate` (`spatial-nutrients-spray-health.ts:492`). |
| Reachable | Yes | `work-orders.ts:1246` cross-checks the mask; `coverageCappedRate` used inside every zone apply. |
| Executed | Yes | `zoneWorkedFraction` supplies zone progress into fertilizer/spray/manure calls (`crop-zone-commit.ts:95-102,676-738`). |
| Effective | Partial | Caps rate by `min(1, workedFraction)`, so a half-worked *zone* gets half rate. It does not change which cells burn. |
| Observable/recoverable | No | The per-cell burn outcome is not exposed. |
| Settled/durable | Yes | `qDayRollup` averages cells per zone then acres-weights zones (`spatial-nutrients-spray-health.ts:1198-1222`; `grid-tick.ts:996`). |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- Tool/schema: zoned work order with `cellM`/zone scope.
- Registration/availability: `coverageMetadata` (`coverage.ts:185`), `advanceWorkOrder` (`work-orders.ts:1246`).
- Handler: `applyFertilizerToZones` → `coverageCappedRate(rate, workedFraction)` (`spatial-nutrients-spray-health.ts:544-547`).
- Engine mutation: rate deposited into targeted `zoneSoils` only (`crop-zone-commit.ts:699-709`).
- Scheduler/Night caller: `closeNightChunks` (`grid-tick.ts:885-1008`).
- Persisted state/invariants: `order.zoneProgress` and `order.coverage.doneAcres` (`work-orders.ts:1275-1291`).
- Observation/alert: `qDayByZone` via `get_grid_status`.
- Ledger/NAV: zone mean quality into NAV.
- Source symbol: `spatial/coverage.ts#workedFraction`, `spatial-nutrients-spray-health.ts#qDayRollup`.
- Evidence class: source-verified.

## Residual dilution

`qDayRollup` takes the arithmetic mean of every cell in a zone (`spatial-nutrients-spray-health.ts:1208-1217`). `qDay` is initialised to 1 per cell (`layers.ts:129`) and only dirty chunks are re-closed at Night (`grid-tick.ts:956-986`). A burned subset of a zone is therefore averaged with neutral 1.0 cells, so the zone mean moves only by the burned fraction. That is a mean-dilution at the roll-up even though the application deposit is not diluted. `workedFraction` also does not act as the denominator of the mean; it only scales the applied rate.

# Stage 6 — Settlement

Trace irrigation completion into soil water, ET/Ky yield, waterlogging/drainage, nutrient uptake, pumping-energy ledger entries, right/well NAV, and the eventual graded lot; compare sale outlets for identical moisture/quality/lien/delivery gates. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Completion writes soil water, permit usage and energy event | source-verified | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion:1594` |
| Reachable | Completion is scheduler-driven from an accepted order | source-verified | `registry-work-orders.ts#createIrrigateWorkOrder` |
| Executed | `applyIrrigateCompletion` mutates state | source-verified | `water-rights.ts:1792-1852` |
| Effective | ET-deficit yield factor consumes soil water: `1 - Y/Ym = Ky(1 - ETa/ETm)` | source-verified | `src/farmbench/engine/yield.ts#etDeficitYieldFactor:308`, `#WATER_STRESS_KY:195`; `soil.ts#waterStress:667` |
| Observable/recoverable | Wasted-water mm recorded when soil is at capacity; notices | source-verified | `water-rights.ts:1764-1805` |
| Settled/durable | `IRR-<order>` event capped; right usage persists | source-verified | `water-rights.ts:1792-1815` |
| Repeatable/economical | Retry settles same effect data | source-verified (design) | `lat.md/crop-operations.md#Operation handlers` |

## Trace

- **Tool/schema:** irrigation completion effect data (mm, stage, uniformity, zone keys).
- **Registration/availability:** work order must exist.
- **Handler:** `applyIrrigateCompletion`.
- **Engine mutation:** soil water (field and zones), right `usedMl`, event.
- **Scheduler/Night caller:** scheduler completion hook; Night water ops.
- **Persisted state/invariants:** soil, rights, events, zone settlement.
- **Observation/alert:** capacity clamp, burst, no-right, over-allocation, pivot uniformity.
- **Ledger/NAV:** pumping energy cost; right asset.
- **Source symbol:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `src/farmbench/engine/yield.ts#etDeficitYieldFactor`.

## Defects

- **F27-01 (High):** volume/energy from `appliedMm`, soil from effective acre-weighted mm (`water-rights.ts:1749-1791`).
- **F27-02 (Medium):** `stageWeight` (up to 1.5) and uniformity can raise effective soil water above the metered mm (`water-rights.ts:1724-1760`; `IRRIGATION_STAGE_WEIGHTS:819-832`).

## Verdict

**Partially functional.** Soil/ET/yield consumption is wired to persisted water, but the metered-versus-delivered reconciliation does not balance.

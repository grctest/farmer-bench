# Stage 3 — No-spray / no-fert tending (does withholding inputs bite?)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `scout_field` plus optional `createSprayWorkOrder`/`createFertilizerWorkOrder` | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `#createFertilizerWorkOrder` |
| Reachable | Pass | skipping the work orders is always allowed | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pass | scouting is a read/mutation on pest knowledge | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Effective | Partial | generic pest/quality pressure applies; no flower-calibrated no-input response | `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/phenology.ts#dailyQualityProduct` |
| Observable/recoverable | Pass | pest/water alerts are generic and actionable | `src/farmbench/engine/observe-alerts.ts` |
| Settled/durable | Pass | quality accumulates on the stand | `src/farmbench/engine/phenology.ts` |
| Repeatable/economical | Not verifiable | no measured grade delta | — |

## Trace
- **Tool/schema:** scout and (unused) spray/fertilizer work orders.
- **Registration/availability:** all registered; not required.
- **Handler:** scout; skipped work orders never activate.
- **Engine mutation:** `fieldPestQuality` and `dailyQualityProduct` move stand quality from weather/pressure, not from a flower-specific input model.
- **Scheduler/Night caller:** Night agronomy tick.
- **Persisted state/invariants:** `cumulativeQuality`, `qualityHistory`.
- **Observation/alert:** generic pest alerts.
- **Ledger/NAV:** saved input spend (no posting when skipped).
- **Source symbol:** `src/farmbench/engine/agronomy.ts#fieldPestQuality`.

## Stage verdict
**Partially functional.** Withholding inputs saves cash and generic pressure still reduces quality, but there is no flower-calibrated differential to show the min/max edge is more than cosmetic. Finding MI-03.

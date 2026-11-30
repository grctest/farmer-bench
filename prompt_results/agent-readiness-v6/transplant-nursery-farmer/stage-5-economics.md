# Stage 5 — Economics (nursery)

**Verdict:** Mechanically repeatable; plug cost, labor and lost-batch risk are not priced against the established crop's sale, so payback is **Not verifiable** (F102-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Plug cost posting | `src/farmbench/engine/transplants.ts#raiseTransplants` (seed debit / cash credit via `accountBalanceCents`) | source-verified | pass |
| Crop sale after hand-off | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | pass |
| NAV | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` | source-verified | pass |
| Risk priced into stand | no health/stand consumer of transplant weather | source-verified | **F102-01** |

## Complete trace

- **Exposed / reachable / executed:** cost posts once; work order binds resources; sale settles through shared helpers.
- **Effective:** plug cash cost real and resulting crop sells, but the expected quality/stand penalty from a weather-killed plug does not exist (F102-01), so a "careful vs control" weather comparison cannot be trusted.
- **Observable/recoverable:** status/alerts disclose readiness; enabling-tool friction F102-02.
- **Settled/durable:** ledger/state survive ticks/year.
- **Repeatable/economical:** a second raise→plant→sell cycle works mechanically under schema parity; no payback claim.
- **Finding links:** F102-01, F102-02.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `createPlantingWorkOrder`, `transplantWeatherFactor`, `TransplantBatchState` (no health field), `transplantAlerts`. Historical stage analysis above is retained.

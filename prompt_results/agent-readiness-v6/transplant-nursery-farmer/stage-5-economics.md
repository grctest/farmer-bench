# Stage 5 — Economics (nursery)

**Verdict:** Mechanically repeatable; plug cost, labor and lost-batch risk are not priced against the established crop's sale, so payback is **Not verifiable** (F102-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Plug cost posting | `src/farmbench/engine/transplants.ts#raiseTransplants:169-188` (seed debit / cash credit, `accountBalanceCents`) | source-verified | pass |
| Crop sale after hand-off | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | pass |
| NAV | `src/farmbench/engine/scoring.ts#computeDetailedNav:1484`, `#scoreFarmRun:968` | source-verified | pass |
| Risk priced into stand | no health/stand consumer of transplant weather | source-verified | **F102-01** |

## Complete trace

- **Exposed / reachable / executed:** cost posts once; work order binds resources; sale settles through shared helpers.
- **Effective:** plug cash cost is real and the resulting crop sells, but the expected quality/stand penalty from a weather-killed plug does not exist (F102-01), so a "careful vs control" weather comparison cannot be trusted.
- **Observable/recoverable:** status and alerts disclose readiness; enabling-tool friction is F102-02.
- **Settled/durable:** ledger and state survive ticks/year.
- **Repeatable/economical:** a second raise→plant→sell cycle works mechanically under schema parity; no payback claim is made.
- **Finding links:** F102-01, F102-02.

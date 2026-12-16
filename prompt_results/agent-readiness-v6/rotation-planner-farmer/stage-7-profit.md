# Stage 7 — Profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Work-order costs | pass | planting/harvest consume seed, machine hours, fuel and wages | source-verified |
| Crop quality/yield | pass | rotation factor enters management quality; continuous-corn ceiling at harvest | source-verified |
| Graded lot settlement | pass | `harvestToInventory`, `settledLotPriceCents` | source-verified |
| Inventory/NAV | pass | `scoreFarmRun` values lots; dual-basis NAV | source-verified |
| Second season | pass | field history is year-indexed and bounded to four seasons; second-year planting sees the prior season | source-verified |
| Year-boundary persistence | pass | history, plans, lots persist in run state | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Diverse vs tight comparison | not established | requires a fixed-seed run pair | not verifiable |

## Trace

- Harvest/settlement: `crop-completion.ts#applyCropWorkOrderCompletion`, `harvest.ts#harvestToInventory`, `market-sale-paths.ts#settledLotPriceCents`.
- Invariants: `assertStateInvariants`, `assertFarmPlanState`, `assertTillageState`.
- Symbols: `scoreFarmRun`.

## Notes

The engine can prove that rotation factors change quality and that zoned fields are penalised twice; it cannot prove that a diverse plan out-earns a tight one without a run. No seed establishes profitability.

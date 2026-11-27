# Stage 6 — Yield and profit

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards keeping N out of loss pathways.

**Exposed / reachable / functional**

- Soil N/P/K feed `nutrientSufficiency` and `nutrientQuality` in the agronomy tick (`src/farmbench/engine/agronomy.ts:695-706`, `:1201-1203`), which multiplies cumulative quality → yield → graded lots and cash (`lat.md/crops.md#Yield and harvest`).
- Soil N/P/K sufficiency is priced into NAV by `environmentalQualityBreakdown.soilQualityCents` (`src/farmbench/engine/scoring.ts:285-328`, `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`), folded at `:438`. The `soil_fertility` environmental lens demonstrates the NAV channel (`src/farmbench/runner/lifecycle-drivers-environmental.ts:36-48`, `:98-114`).

**Broken / missing for an AI agent**

- There is **no nitrogen-loss lens**: `ENVIRONMENTAL_LENSES` (`:6-12`) prices static soil fertility setpoints (N=95/20), not mineralization/denitrification/leaching flux, so no paired driver proves that avoiding loss pays.
- Because drainage and wet-spring retention are unwired (stages 3-4) and the process ledger is discarded (stage 5), an agent cannot observe or verify the causal chain "less loss → higher N → higher yield/NAV" within a season.
- The prompt's example seed 1 is unprofitable (`docs/reference/scripted-year-baseline.json:16-21`); seeds 2/3 are profitable (`:26-42`) but the scripted driver makes no N-timing decision.

**Fix.** Add a `nitrogen_loss` counterfactual with the same seed and paired early/late or drained/undrained applications, publish NAV deltas on a profitable seed, and surface a season N-balance line in `get_nitrogen_balance`/`buildObservation`.

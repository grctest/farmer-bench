# Stage 13 - Profit, invariants and repeatability

**Verdict: Not verifiable (economic); technically partial.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Fixed-seed 365-day reconciliation | Not run (no harness authorization). **not re-probed.** |
| Construction cost | 400,000c (`infrastructure-assets.ts:344`) |
| Daily operating cost | ~1,710c/day at default setpoints (`infrastructure-assets.ts:622-652`) -> ~624,150c/year |
| NAV treatment | Double counted (Stage 11) |
| Invariants across build/load/failure/repair | Capacity and storage-quality invariants exist (`invariants.ts:804-823`; `invariants-sensing-marketing-water.ts:199-206`); no asset-link or NAV-double-count invariant |
| Second season | Setpoints/condition/decay memory are plain persisted fields, so they survive a year boundary by construction (source-verified); not run |

## Trace

Source arithmetic shows annual energy/handling (~624,000c) exceeds the capital cost
(400,000c) at the default setpoints, so profitability depends entirely on preserved
grade value and avoided spoilage - neither of which can be established without a
fixed-seed run. The prompt's remaining caveat F-C6 (economics unevidenced) still
stands. Technical support is partial because the capacity, sale-gate and NAV defects
in Stages 3, 8 and 11 would distort any measured margin.

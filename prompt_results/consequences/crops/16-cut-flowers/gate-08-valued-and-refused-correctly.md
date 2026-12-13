# Gate 8 — Valued and refused correctly

**Verdict: Met with one settlement-truth defect.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `settle_florist_demand`, `sell_direct` on `florist_direct`/`flower_cull`, `sell_spot_lot` |
| Handler | `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts`); `directSaleEffectiveGrade`/`channelAcceptsGrade` (`src/farmbench/engine/direct-channels.ts`, `src/farmbench/tools/registry/market-channels.ts`); `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`) |
| Grade truth | `settleFloristDemand` uses `flowerLotHoldingFailed(state, lot) ? 'cull' : persistedFlowerSaleGrade(lot)`. `advanceStoredCropQuality` writes the decayed grade back onto `lot.grade`, so Night downgrades reach every reader. `hold_flowers` ignores caller `grade`/`priceCents`. |
| Demand cap | `floristDemandCapBunches` 120–480 seeded per crop/year; `flowerDemandHeadroom` subtracts settled bunches; settlement refuses `CAPACITY_EXCEEDED` above headroom |
| Cull exclusion | `cull` is not saleable in `settleFloristDemand` (`QUALITY_REFUSED`, enabling `sell_direct`); `florist_direct` accepts a/b/c only; `flower_cull` accepts cull only |
| Defect | A settlement that prices zero bunches (all lots refused) still returns `ok: true` and records a zero-revenue settlement row for the day, blocking a same-day retry (CF-03) |
| Exact source symbol | `settleFloristDemand`, `persistedFlowerSaleGrade`, `channelAcceptsGrade` |
| Evidence class | source-verified |

No caller label was found that lifts a cull lot to a premium grade; the persisted grade is the authority at every outlet.

# Gate 8 — Valued and refused correctly

**Verdict: Met with one settlement-truth defect.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `settle_florist_demand`, `sell_direct` on florist/cull channels, `sell_spot_lot` |
| Handler | `settleFloristDemand`, `channelAcceptsGrade`/`directSaleEffectiveGrade`, `settledLotPriceCents` |
| Grade truth | `persistedFlowerSaleGrade(lot)` prefers the stamped lot grade, which `advanceStoredCropQuality` updates from the decayed snapshot; a failed cooler forces cull via `flowerLotHoldingFailed` |
| Demand cap | `FLORIST_DEMAND_MIN_BUNCHES = 120` .. `MAX = 480`, per crop/year, `CAPACITY_EXCEEDED` above headroom |
| Cull exclusion | `settleFloristDemand` refuses cull-only inventory (`QUALITY_REFUSED`, enabling `sell_direct`); `flower_cull` is the cull channel |
| Defect | A zero-priced settlement still records an `ok: true` row and blocks same-day retry (OS-03) |
| Exact source symbol | `settleFloristDemand`, `persistedFlowerSaleGrade` |
| Evidence class | source-verified |

No caller label was found that lifts cull to a premium grade at an outlet.

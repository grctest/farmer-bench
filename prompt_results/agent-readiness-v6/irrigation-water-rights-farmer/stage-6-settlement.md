# Stage 6 - Settlement and sale gates

Irrigation completion into soil water, ET/Ky yield, waterlogging/drainage, nutrient uptake, pumping energy, right/well NAV and the graded lot; sale-outlet gate parity; double-counting checks. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Soil water | Applied depth is clamped to field capacity; retained vs wasted mm are separated and wasted water is recorded on the event | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (`:1837-1878`) | source-verified | Pass |
| ET/Ky yield | Water stress drives the ET-deficit yield factor with the published Ky coefficient; stress is computed from soil water, not a caller label | `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `#WATER_STRESS_KY`; `src/farmbench/engine/soil.ts#waterStress` | source-verified | Pass |
| Waterlogging/drainage | Excess water above field capacity is wasted; drainage outlet and drainage state bound removal | `water-rights.ts:1837-1845`; `water-operations.ts#setDrainageOutlet` | source-verified | Pass |
| Nutrient uptake | Irrigation water drives crop nutrient uptake settlement through the same agronomy path | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/agronomy.ts` | source-verified | Pass |
| Energy ledger | Pumping kWh x right tariff posts a balanced energy entry; caller tariff is ignored | `water-rights.ts:1879-1893`; `water.ts:359-365` | source-verified | Pass |
| Right/well NAV | Water rights and wells are capital assets carried in NAV; usedMl affects the remaining right, not the asset value directly | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `lat.md/scoring.md` | source-verified | Pass |
| Graded lot | Harvest grade resolves from crop quality through `harvestGradeForCrop`; moisture/tare/value factors settle the lot | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`; `market-sale-paths.ts#settledLotPriceCents` | source-verified | Pass |
| Sale outlet parity | Spot, elevator, direct and specialty outlets share lot hold, lien, delivery and caller-price rules; raw crop lots are redirected from `sell_product` | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified | Pass |
| No double count | Permit usage is charged once per completed order; VRI does not post a second right usage; saved water cannot be counted twice through stage weighting because stage weight changes effective soil depth, not `usedMl` | `water-rights.ts:1894-1907` (single rights map) | source-verified | Pass |
| VRI charge mismatch | Permit/energy use `appliedMm`, soil uses acreage-weighted zone depth | `water-rights.ts:1835,1848-1858,1894-1907` | source-verified | F27-01 (High) |
| Invariants | Water invariant bounds usedMl to the annual limit, well capacity/condition and event fields | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` | source-verified | Pass |

## Notes

- Stage weighting and uniformity alter the soil-water effective depth; they do not alter the pumped volume. VRI, by contrast, alters the delivered depth per zone while the pumped volume stays at the nominal - that asymmetry is F27-01.
- Sale gates are shared across outlets; no irrigation-specific bypass was established (source-verified).

# Gate 3 — Progressive and bounded

Aging, grade decay, moisture dockage, standing drift and debt worsen under published clamps with integer cents and quantities. Evidence class: **source-verified**; no runtime samples.

## Bounds actually read on the valuation path

| Quantity | Bound | Authority |
|---|---|---|
| Grade haircut | per-grade share from the canonical table; unknown/`_downgraded` default 0.05 | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `#DEFAULT_GRADE_DISCOUNT` |
| Product grade multiplier | clamped to `[0.25, 1.5]` | `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` |
| Scale shrink | must stay below 100% of delivered quantity; throws otherwise | `src/farmbench/engine/elevator.ts#elevatorScaleShrink` |
| Bin-mixing dockage | share `min(0.25, (spread − 2) × 0.04)`; zero at ≤2 pts | `#binMixingDockageCents` |
| Bin grade after mixing | ladder step at >2 pts, `sample` at >5 pts | `#binGradeAfterMixing` |
| Cracked-grain dockage | share capped at 0.5, priced at half | `#crackedGrainDockageCents` |
| Mycotoxin grade cap | index ≥ threshold forces `sample` at every grain outlet | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` |
| Buyer price/terms multiplier | ±5% price, ±10% terms around score 50, further scaled by regulator weight 0.25 | `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier`; `buyer-standing.ts#regulatorComplianceFactor` |
| Delivery-miss penalty | 8 cents/bu × missed bushels | `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU` |
| Late processor sale | 5% discount | `src/farmbench/engine/livestock-processing.ts#PROCESSOR_LATE_SALE_DISCOUNT_SHARE`, `#applyLateSaleDiscountCents` |
| Specialty discount | clamp at 40 cents/bu | `src/farmbench/engine/specialty-contracts.ts#MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU`, `#clampSpecialtyDiscountCents` |
| Refused-lot disposal | floor 2,500 and cap 50,000 cents | `src/farmbench/engine/food-safety.ts#LOT_DISPOSAL_COST_CENTS`, `#LOT_DISPOSAL_MAX_CENTS` |
| Waste night liability | 50,000 cents per tick | `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| Standing | clamped 0..100 | `src/farmbench/engine/direct-channels.ts#clampStanding`, `reputation.ts#REPUTATION_MIN_SCORE`/`#MAX_SCORE` |

Money is integer cents throughout: `buildSettlementTicket` computes each line with `Math.round` and rejects unsafe integers (`elevator.ts:929-1043`), `settledLotPriceCents` rounds every stage (`market-sale-paths.ts:474-710`), and `cullSettlementCents` rejects unsafe proceeds (`livestock-processing.ts:589-643`).

## Progressive degradation

| Chain | Progression | Bound |
|---|---|---|
| S-WET | wet lot held → Night shrink and grade aging (`advanceStoredCropQuality`, `grainGradeAfterAging` only move down the ladder) → sample grade → lower quote | ladder ends at `feed`/`sample`; no upgrade path |
| S-MISS | each missed window adds bushels to the funds key and drops standing once | standing 0..100; penalty linear in missed bu |
| S-WITHDRAW | clock counts down, never up (ticks monotone) | `max(0, start + withdrawal − current)` |
| S-DISTRESS | insolvency days and negative-cash days accumulate until a terminal reason | `bankruptcyReason` order fixed |

`grainGradeAfterAging` (`src/farmbench/engine/markets.ts:1188-1217`) indexes only forward in `GRAIN_AGE_LADDER`; there is no branch that raises a grade from aging. `advanceStoredCropQuality` applies one nightly shrink and regrades in place, capped at cumulative loss 0.95 (lat: crops#Crop quality and rotation memory). The forced-liquidation window readout is bounded (`forcedWindowDeadline`, `MAX_FORCED_WINDOW_IDS = 8`).

## Verdict

Gate 3 passes. All magnitudes are bounded, integer-cents, and monotone in the worsening direction. The table values are published provisional magnitudes (several flagged `estimate`/low confidence in the catalog), so calibrated accuracy is not claimed.

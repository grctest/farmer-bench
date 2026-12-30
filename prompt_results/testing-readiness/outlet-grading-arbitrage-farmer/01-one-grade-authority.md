# One grade authority

## Scope

The same persisted lot must grade identically at every outlet before channel-specific docks.

## What the design promises

- The single grade-haircut table is `CANONICAL_GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts`), aliased by `market-sale-paths.ts#GRADE_DISCOUNTS`; `qualityAdjustedPriceCents` is the shared price helper.
- Every outlet prices the closed lot through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`), which re-derives quality gates from lot-carried state.
- `lat.md/crop-operations.md#Quality grading` and `lat.md/marketing-channels.md#Unit-aware crop sale routing` describe one persisted grade read by spot, direct, elevator, contract and processing paths.

## Source verification

| Symbol | Role | Evidence |
|---|---|---|
| `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | one table (identity-equal to `GRADE_DISCOUNTS`) | source-verified |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | shared settlement price | source-verified; 9 call sites |
| `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | shared grade haircut | source-verified |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts` | spot quote via `settlementGradeCapForLot` | source-verified |
| `src/farmbench/tools/registry/market-channels.ts` | direct quote via `directSaleEffectiveGrade` | source-verified |
| `src/farmbench/tools/registry/logistics.ts` | elevator via `effectiveGradeForLot` + mixing + reveal | source-verified |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | grade authority for direct/elevator | source-verified |
| `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` | spot-specific cap including fail-closed moisture rule | source-verified |

## Runtime observations (seed 1, 500 bu corn)

| Scenario | Outlet | Grade | Effective price / bu | Cash delta |
|---|---|---|---|---|
| 15% moisture, `sample` grade | `sell_spot` | `sample` | 460 with 15% haircut (391 payable) | +195,011 |
| 15% moisture, `sample` grade | `sell_direct` (`direct_csa`) | `sample` | 434 (511 × 0.85) | +173,000 |
| 15% moisture, `sample` grade | `settle_elevator` | `sample` | 391 | +195,500 |
| 15% moisture, `grade_1` + 21% bin mate | `sell_spot` | `grade_1` | 460 | +229,425 |
| 15% moisture, `grade_1` + 21% bin mate | `settle_elevator` | `sample` | 391 | +195,500 |
| no `moisturePct`, `wetHoldingHours: 40` | `sell_spot` | `sample` | 460 with haircut | +195,011 |
| no `moisturePct`, `wetHoldingHours: 40` | `sell_direct` | `grade_1` | 511 | +233,000 |
| no `moisturePct`, `wetHoldingHours: 40` | `settle_elevator` | `grade_1` | 460 | +230,000 |

The common `sample` haircut is applied with one rate at all three outlets, so the headline grade table is shared. Two divergences remain:

1. **Bin mixing and inspection reveal are elevator-only.** `settle_elevator` runs `binGradeAfterMixing(effectiveGrade, moistureSpreadPts)` and `inspectionDefectReveal` (`src/farmbench/tools/registry/logistics.ts`); `spotQuoteForLot`/`sell_spot` and `directSaleEffectiveGrade` do not. A lot sharing a bin with a 21% mate has a 6-point spread and grades `sample` at the elevator but `grade_1` at spot.
2. **Fail-closed missing-moisture cap is spot-only.** `sell_spot` calls `settlementGradeCapForLot`, which turns a bushel lot with missing `moisturePct` and non-zero `wetHoldingHours`/`donRiskPct` into `sample`; `effectiveGradeForLot` returns the persisted grade when moisture is absent, so direct and elevator keep `grade_1`.

Related: any hard quality refusal (`CROP_QUALITY_REFUSED`) exits as `HARNESS_ERROR` because the code is not registered, masking the grade result. See `findings-and-fixes.md` F1.

## Rejection codes observed

- `NON_BUSHEL_LOT` / `ELEVATOR_REJECTED` for bunches (see 04).
- `CROP_QUALITY_REFUSED` is produced by the engine for dry bean 25% moisture and barley DON 60 (both `sell_spot` and `settle_elevator`), but the dispatcher returns `HARNESS_ERROR` (unregistered code).

## Score effects

The elevator-only `sample` downgrade on a co-stored lot costs 460 → 391 c/bu: −69 c/bu, or −34,500c on a 500 bu lot, and the same lot earns that higher spot price. The missing-moisture divergence is 391 vs 511 c/bu (direct) and 391 vs 460 (elevator), i.e. +42,000c and +34,500c on 500 bu respectively at direct/elevator.

## Verdict

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **Partial / parity breached** (F4, F5, F1)

# Stage 12 — Unsellable and failed output

## Scope

Verify the fallback when a dry-bean lot fails the 22 % severe gate, draws a sample grade
on mycotoxin suspicion, or is rejected at an outlet: zero-payable disposal, 0.8× contract
fallback, and no double sale or cash mint.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Severe-moisture / split / FM refusal for dry bean | source-verified | `crop-quality.ts#cropQualityRefusal` (`DRY_BEAN_SEVERE_MOISTURE_PCT` 22, `DRY_BEAN_REFUSAL_SPLITS_PCT` 10, `DRY_BEAN_REFUSAL_FM_PCT` 6) |
| Refusal → zero payable + disposal cost | source-verified | `market-sale-paths.ts#refusedSaleDisposal`; `food-safety.ts#refusedLotDisposal`, `#disposeRefusedLot` |
| Sample-grade suspicion via mycotoxin | source-verified | `drying.ts#mycotoxinRiskIndex`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`; `registry/markets-tool-sell-spot.ts#settlementGradeCapForLot` |
| Contract fallback 0.8× without a signed buyer | source-verified | `timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` (not dry bean), `#CONTRACT_FALLBACK_AUTHORISED_CROPS` includes dry bean |
| A refused lot cannot be sold twice | source-verified | `food-safety.ts#disposeRefusedLot` removes the lot; ledger keyed by lot id; `lotSettlementGuard` |
| Invariants catch corrupting states | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; called in `tick.ts:122`, `dispatcher.ts:1660` |
| Sample grade accepted at grain outlets | source-verified | `settledLotPriceCents` (`resolvedGrade` → `sample`); `GRADE_DISCOUNTS.sample` 0.15 |
| Grain storage grade aging for refused/sample lots | **source-verified gap** | `market-system.ts#ageStoredGrainGradesNight` only ages `bu` lots (F-01) |

## Trace

- **Exposed / Reachable** — `sell_spot`, `sell_direct`, `settle_elevator`, `feed`
  (`sell_bulk_lot`/disposal tools).
- **Executed** — a refused lot returns zero payable with a disposal cost; a sample lot
  prices at the 0.15 haircut; an unsigned lot falls back to 0.8× (not refused).
- **Effective** — a rejected lot cannot become cash because the sale handler returns
  before ledger posting; `disposeRefusedLot` removes the lot once (id-keyed).
- **Observable** — refusal payload carries `reason`, `grade`, `payableCents: 0` and
  `disposal`.
- **Settled and durable** — documented; `assertStateInvariants` runs after each dispatch.

## Verdict

**Partially functional** (source-verified): refusal and disposal are sound, but the
storage aging path for these lots is bypassed by F-01, and the split/FM refusal inputs
have no producer (F-03). No runtime probe.

## Post-implementation addendum (2027-01-01)

F-01 and F-03 are fixed: stored dry-bean `lb` lots age at Night (`ageStoredGrainGradesNight`)
and splits/foreign material are now produced at harvest, so the refusal inputs fire.
Verdict: **Fully functional**. Evidence: `DB-14` and `DB-16` in
`tests/unit/entity-readiness/crops-dry-bean.test.ts`.

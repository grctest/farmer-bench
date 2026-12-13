# Gate 8 - Valued and refused correctly (oats)

**Verdict: Pass for persisted grade/moisture/test weight; one field-DON gap.**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_grain` spot/contract/elevator, donation, feed diversion, straw sale. |
| Registration and availability predicate | `TOOL_REGISTRY`; elevator severe-moisture gate; food-grade oats programme gates in `markets-specialty.ts`. |
| Handler | `market-sale-paths.ts#settledLotPriceCents` (:474); `elevator.ts#buildSettlementTicket` (:929). |
| Engine mutation | Lot consumed; cash/receivables posted; grade cannot be upgraded by a caller. |
| Scheduler/Night caller | Sale tool; Night limit orders use the same quote chain. |
| Persisted state | Grade, moisture, test weight, donRisk, storageQuality. |
| Observation/alert | Refusal reason/disposal in the sale result. |
| Recovery action | Dry, divert to feed, sell at sample. |
| Buyer/disposal gate | `GRADE_DISCOUNTS` (`sample` 0.15, `feed` 0.12, `light test weight` 0.08); oats is contract-discounted (0.8 fallback without a buyer when the food-grade programme is claimed, `CONTRACT_DISCOUNTED_CROPS`); `failedLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; ticket lines for shrink/drying/grade/mycotoxin/mixing. |
| Exact source symbols | `settledLotPriceCents` (:474-560); `buildSettlementTicket` (:929); `drying.ts#effectiveGradeForLot` (:1370); `timing-curves.ts#contractSettlementMode` (:1102); `crop-quality.ts#grainTestWeightBand` (:2702). |
| Evidence class | source-verified. Runtime not re-probed. |

## Truth consumption

- The 32 lb/bu basis is the catalog test-weight band; a poor stand can grade
  `light test weight` (8% discount) rather than being silently priced on a
  56 lb/bu default.
- Persisted refusal, DON (when stamped), bruise and severe moisture override
  the caller grade.
- Straw is a separate lot with a once-only income stamp.

## Gap (OO-M2)

`cropQualityRefusal` has no oats row (`crop-quality.ts` :2260-2360 covers
dry_bean and barley), and the whole-field harvest path never stamps
`donRiskPct` for oats. A DON-suspect oats lot is therefore refused only if
the storage mycotoxin index reaches the sample threshold; the field Fusarium
truth is not persisted. The elevator severe-moisture gate (16%) still applies.

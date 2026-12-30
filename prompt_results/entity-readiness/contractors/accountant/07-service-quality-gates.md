# 07 — Service quality and gates

## Scope

Confirm the advice path applies the accuracy/bias draw, a low-quality roll
degrades a downstream gate rather than a display label, the
§179/bonus/MACRS election is coherent with asset basis, the cash-flow
projection respects the lender package document set, and a poor draw changes a
consumer.

## Evidence matrix

| Gate | Source | Outcome | Check | Evidence |
|---|---|---|---|---|
| Accuracy/bias draw applied | `advanceConsultationNight` (`skill`, `confidence` formula) | deterministic from seed/stream/day/id | pass | source-verified |
| Quality grade | `quality = round(confidence * grounding * 1000) / 1000` | `grounding` 0.6–1.0 from basis/postings/inventory | pass | source-verified |
| Poor draw degrades suggestion | `quality < 0.6 → seek_second_opinion`, else `netCents` sign | observed on reply | pass | source-verified |
| Poor draw degrades lender gate | `resolveProjectionArtifact` requires `quality >= MIN_PROJECTION_QUALITY(0.5)` | `file_lender_package` returns `MISSING_DOCUMENT` | pass | source-verified |
| Tax deliverables gated by quality | `if (quality >= MIN_PROJECTION_QUALITY)` | only then tax markers emitted | pass | source-verified |
| Election coherent with basis | `taxElectionState` derives `eligibleSpendCents` from `recordedPurchaseBasisCents`, caps at §179 cap, bonus on remaining, MACRS life | numbers state-derived | pass | source-verified |
| Election is a valid choice | deliverable just stamps `${TAX_ELECTION_PREFIX}${year}:${election.assetClass}` with default `machinery`, even with zero basis | blocks real election | **fail** (ACC-02) | source-verified |
| Filing is coherent with prepayments | marker uses `prepaidApplied = min(income, deductions)` | wrong prepayment; blocks `file_tax_return` | **fail** (ACC-01/07) | source-verified |
| Projection respects package doc set | `file_lender_package` only accepts verified artifact; bare name rejected | one of the six documents | pass | source-verified |
| Projection readable | content discarded | not observable | **fail** (ACC-05) | source-verified |

## Detail

`grounding` is computed inside `advanceConsultationNight`:

```
0.6
+ 0.15 if taxElectionState(state).eligibleSpendCents > 0
+ 0.15 if buildCashFlowReport(state.ledger).postingCount > 0
+ 0.10 if state.inventory.length > 0
```

`quality` is `confidence * grounding`, rounded to 3 decimals. It is persisted
on `CashFlowProjection.deliverable.quality`. Because `resolveProjectionArtifact`
checks `quality >= 0.5`, a low roll genuinely blocks package completion
(the committed test F-04 searches seeds for a low and high roll and asserts
that only the high reply satisfies `verifiedProjectionDocumentKeys`). The
suggestion switches as well (`quality < 0.6` → second opinion). So the draw is
not cosmetic.

However, the "filing" and "election" deliverables are not derived through the
tax tools:

- the election document key only carries the current `assetClass` (default
  `machinery` when no election was made), not a validated election or its
  §179/bonus/MACRS amounts;
- the filing document key has a wrong `prepaidApplied` (`min(income,
  deductions)` instead of the prepaid tax authority) and, worse, is the same
  prefix the statutory filer uses;
- `file_tax_return` reads `tax_filed:` and rejects `ALREADY_FILED`, so the
  proper gate is closed rather than opened.

The lender package side is sound: `LENDER_PACKAGE_DOCUMENTS` includes
`cash_flow_projection`; `lenderFiledDocuments` only reports it when a
year-stamped verified projection is present; `lenderPackageStatus` otherwise
marks it missing; `operatingLineLimit` then applies the 80%/1pt incomplete
penalty.

## Status

**Partially functional** (source-verified).

- Quality draw and lender gate: live and consequential.
- Tax filing/election deliverables: corrupt the tax seam (ACC-01, ACC-02).

## Findings

- ACC-01 (Critical), ACC-02 (High), ACC-05 (Medium), ACC-07 (Medium).

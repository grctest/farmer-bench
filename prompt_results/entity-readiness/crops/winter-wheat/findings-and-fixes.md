# Findings and fixes - winter_wheat

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| WW-01 | Critical | `year_offset: 1` harvest is unreachable in a 365-day run (`HARVEST_HORIZON_REQUIREMENTS` requires 730). The core loop cannot complete in the benchmark horizon. | Either support multi-year attempts for winter wheat or mark it out of the 365-day scored set; keep the explicit 730-day refusal. | Positive: a 730-day attempt harvests and sells. Negative: a 365-day attempt is refused with the named reason and mints nothing. |
| WW-02 | High | Whole-field harvest-window end omits the year offset. | Apply `year_offset` when computing the window end ordinal in `src/farmbench/tools/registry-work-order-harvest.ts`. | Positive: window end matches the gate's absolute day. Negative: same-year crops are unchanged. |
| WW-03 | Medium | Seed is priced at the 1c/seed ledger floor unless a catalog seed price resolves. | Ensure the `seed-*` SKU price is used for winter wheat. | Positive: seed expense equals catalog price x seeds. Negative: no floor price is applied. |
| WW-04 | Low | Vernalization progress visibility: `stageForStandGdd` gates flowering but field status must render progress. | Publish `vernalizationHours`/required on the field observation. | Positive: agent sees progress. Negative: a warm autumn is not mistaken for a normal one. |
| WW-05 | Low | Catalog provenance estimate/low. | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |

## Not re-reported (resolved in current source)
- The vernalization flowering gate is live (`stageForStandGdd`).
- `waterStressKyDiagnostics` is live; `settledLotPriceCents` is the sale authority.

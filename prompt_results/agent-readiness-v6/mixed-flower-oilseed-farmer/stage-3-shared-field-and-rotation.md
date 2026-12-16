# Stage 3 — Shared field and rotation

**Verdict: partially functional.** Both blocks write one bounded history and interval reasons are visible, but the default acceptance remains advisory (prior R-01 in prompt 89) and the merged zone history can hide a repeat.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `record_crop_plan`, `plant_field`, `get_field_status` | source-verified |
| Reachable | pass | both crops are plantable across seasons | source-verified |
| Executed | pass | `withFieldHistory` (`field-history.ts:24`), `yearsSinceHistoryCrop` (163), `rotationAcceptance` (149) | source-verified |
| Effective | partial | interval/consecutive reasons computed for both blocks; rejection only with `rotationPolicy: strict` (`registry-work-order-planting.ts:1449-1477`) | source-verified |
| Observable | pass | reasons and penalty factor returned; acceptance readout in observability |
| Settled/durable | pass | history keeps the last four seasons, one row per crop-year |

## Trace

- Engine: `recordCropPlan` (`crop-plan.ts:287`), `withFieldHistory` (24), `rotationAcceptance` (`field-history.ts:149`), `yearsSinceHistoryCrop` (163), `rotationDiversityIndex` (214), `assertHistoryAndGradedLots` (`invariants-extra.ts`).
- Persisted state: `fieldHistory` (last 4), `zoneHistories`, plans.
- Observation: field status and crop guide.
- Ledger/NAV: none.

## Notes

A tight sunflower sequence is visible (`consecutiveYears`, `requiredIntervalYears`) before planting, but it does not block by default. Flower and sunflower rows share the same history series, which is the intended shared rotation memory; no double penalty was observed at field level, though zoned fields already double-apply the rotation quality factor (prompt 89 RP-3).

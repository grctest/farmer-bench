# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; rollover |
| Persisted state | combine/header condition, hours, settings, calibration, repair debt; lot grade/contamination/moisture; harvest summaries (4-year retention). |
| Year-boundary | `harvest-summary.ts#upsertHarvestSummary` keeps four crop years; `storage-logistics.ts#advanceStoredCropQuality` ages lots nightly; no reset of machine stamps. |
| Clamps | cumulative storage loss capped 0.95; summary retention 4 years. |
| Observation | storage/holding-window alerts. |
| Recovery | dry/aerate, repair. |
| Buyer/disposal gate | persisted grade. |
| Ledger/NAV | stored lot NAV. |
| Exact source symbol | `harvest-summary.ts#upsertHarvestSummary`; `storage-logistics.ts#advanceStoredCropQuality` |
| Evidence class | source-verified |

**Verdict: PASS.**

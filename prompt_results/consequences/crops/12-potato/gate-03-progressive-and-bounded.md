# Gate 3 — Progressive and bounded (potato)

Verdict: **supported** for bound shape; **partial** for the time scale.

## Trace tuple

- Public action: harvest late or rough, store warm/wet, skip protection.
- Handler: `crop-quality.ts#potatoCureOutcome`, `#potatoCellarRotSharePct`,
  `#advanceStoredCropQuality`, `#rootCellarConditionMultiplier`.
- Engine mutation: `storageQuality.storability` (0.45–0.95) → monthly loss
  `(1 − storability) × 30` clamped 0.01–0.6 (`crop-quality.ts:1459-1467`), multiplied by cellar,
  clamp condition (protected 1, warm 1.8, wet 2.4, frozen 3), structure condition and ventilation.
  `cellarRotPct` is capped at 60 (`:1214`).
- Bounds verified: storability clamp, monthly loss clamp, cellar rot clamp, cumulative storage
  loss 0.95, integer hundredweight quantity (`Math.round`).
- Persistence: `storageLossPct` and `cellarRotPct` are monotone (never decrease).
- Observation: holding-window alerts; cellar status.
- Recovery: `protectClampLot` +0.1 storability to 0.95 cap, paid 1,200¢ once.
- Ledger/NAV: Night storage debit; lot value falls.
- Exact symbols: `potatoCellarRotSharePct` (`:1189`), `advanceStoredCropQuality` (`:1218`).
- Evidence class: **source-verified**.

## Timing defect

`rootHoldingDays('potato')` returns 11 days from the catalog's *temporary* holding hours
(168–336 h, `grain-handling.json`). `potatoCellarRotSharePct` divides elapsed days by that window
and caps the time factor at 1.5, so by ~17 days the rot share is at its ceiling; the holding-window
status reports "exceeded" after 11 days for a crop normally stored for months. See PT-2. The
clamps themselves are correct.

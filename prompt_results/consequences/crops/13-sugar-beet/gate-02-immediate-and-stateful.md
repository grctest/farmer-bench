# Gate 2 — Immediate and stateful (sugar beet)

Verdict: **supported**.

## Trace tuple

- Public action: plant, harvest, store, protect, sell.
- Handler/mutation: `crop-completion.ts#applyPlantCompletion` writes the stand (GDD 1550,
  4.4/30 °C); `crop-quality.ts:955-978` writes sugar/tare/grade and `storageQuality.storability/
  curingDays`; `storage.ts#store_root_crop` writes `clampCondition`, holding temperature/RH and
  structure binding; `protectClampPaid` writes `clampCondition: 'protected'` and +0.1 storability
  with a ledger debit.
- Persisted before/after: no lot → graded root lot; unprotected → protected; stored → clamp record.
- Scheduler/Night: `advanceStoredCropQuality` regrades sugar/tare and quantity in place.
- Observation: sugar/tare status and clamp days.
- Ledger/NAV: harvest value, clamp/protection cost, sale.
- Exact symbols: `sugarBeetQuality`, `protectClampLot`.
- Evidence class: **source-verified**.

Each chain's first effect is persisted, not a notice. Runtime persistence was not re-probed.

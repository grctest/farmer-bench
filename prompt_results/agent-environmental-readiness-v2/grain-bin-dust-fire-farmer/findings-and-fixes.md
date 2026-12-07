# Findings and fixes

## F-51-M1 — Entry-time dust-fire risk ignores the crop catalog handling profile

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/bin-entry.ts#binDustFireRisk` (`:156-170`)
- Why: it calls `mycotoxinRiskIndex(moisture, temp, hours)` with no `MycotoxinRiskContext`. The
  sale-grade authority does pass the crop profile and aeration equilibrium (`drying.ts:890-962`), so a
  low-safe-moisture or light-test-weight crop is under-scored for entry safety relative to how it is
  later graded. The advisory (40) and loss (60) gates can therefore stay quiet while the lot is
  actually at elevated mould risk.
- Exact fix: resolve the lot's handling profile (and equilibrium moisture if known) and call
  `mycotoxinRiskIndex(lot.moisturePct ?? 14, grainTemperatureC, lot.wetHoldingHours ?? 0, { profile, equilibriumMoisturePct })`.
- Positive regression: for a crop whose profile multiplier is > 1, the same moisture/temperature/hours
  yields a strictly higher `binDustFireRisk` than the flat coefficient.
- Negative regression: for corn's reference profile (multiplier 1) the score is unchanged from today.

## F-51-L1 — Quantity loss from a bin dust/fire is not reflected in the ledger

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/bin-entry.ts#recordBinEntry` (`:350-376`)
- Why: `lossCents` is 10% of value, but `quantityLoss` (2% of bushels) is subtracted from
  `lot.quantity` while `lot.valueCents` is reduced only by `lossCents`. The remaining grain's implied
  unit value rises and the inventory account is not credited for the destroyed bushels, so NAV and
  per-bushel accounting drift from physical inventory.
- Exact fix: compute
  `quantityLossValueCents = round(quantityLoss * (lot.valueCents / max(1, lot.quantity)))` and use
  `lossCents = round(lot.valueCents * BIN_DUST_FIRE_LOSS_SHARE) + quantityLossValueCents` (bounded by
  `lot.valueCents`) in the ledger entry.
- Positive regression: after the event, `valueCents / quantity` for the lot is unchanged (within rounding)
  and the sum of the ledger inventory credits equals the drop in lot value.
- Negative regression: a lot with zero quantity loss posts exactly the old 10% value loss.

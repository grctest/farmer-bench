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
- Re-verified: `bin-entry.ts:156-170` still calls `mycotoxinRiskIndex(moisture, temp, hours)` with no context, while `mycotoxinRiskIndex` applies the catalog profile and equilibrium when given one (`drying.ts:876-962`) (source-verified). Severity unchanged.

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
- Re-verified: `bin-entry.ts:344-377` still posts `lossCents = round(valueCents * 0.1)` to the ledger while subtracting `quantityLoss` from quantity and only `lossCents` from `valueCents` (source-verified). Severity unchanged.

## New findings (enhancement pass)

### NEW-01 (Low) Two different dust-load indices share one threshold set
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#storageDustLoadPct` (`:1899-1922`), `#storageDustStatus` (`:1962-1990`), `STORAGE_DUST_REFUSAL_THRESHOLD = 60` (`:1847`) versus `src/farmbench/engine/bin-entry.ts#binDustFireRisk` (`:156-170`), `BIN_DUST_FIRE_LOSS_THRESHOLD = 60` (`:141`).
- Why: the two indices are different models - the storage index is linear in moisture plus wet-hour/oilseed surcharges, while the bin-entry index is the mycotoxin curve times a humidity factor. The comment claims the refusal gate and the dust/fire loss gate "can never disagree" because the thresholds match, but matching numbers on different scales cannot guarantee that; a lot can be refused by one gate at 60 while the other reads well below 60.
- Fix: give each hazard its own published threshold and name, or compute both gates from one shared state-derived dust/fire index.
- Positive regression scenario: for a lot at 20% moisture and high temperature, the refusal and loss gates report the same index and agree.
- Negative regression scenario: a dry, cool lot remains below both advisory thresholds.

---

## Enhancement pass summary

- Confirmed: F-51-M1, F-51-L1 (2)
- Corrected: none (0)
- Invalidated: none (0)
- New: NEW-01 (Low) (1)
- Runtime not re-probed: the fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days) was not executed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-51-M1 | Medium | OPEN | `binDustFireRisk` still calls `mycotoxinRiskIndex` without a handling profile or equilibrium context (`bin-entry.ts:156-170`) while the sale-grade path supplies them (`drying.ts:876-962`); no register fix. |
| F-51-L1 | Low | OPEN | `recordBinEntry` still posts only the 10% value loss to the ledger while subtracting 2% of bushels from the lot (`bin-entry.ts:350-377`); no register fix. |
| NEW-01 | Low | OPEN | `STORAGE_DUST_REFUSAL_THRESHOLD` (`infrastructure-assets.ts:1847`, index at `:1899-1990`) and `BIN_DUST_FIRE_LOSS_THRESHOLD` (`bin-entry.ts:141`, index at `:156-170`) are both 60 but score different models; no register fix. |
<!-- closure-pass:end -->

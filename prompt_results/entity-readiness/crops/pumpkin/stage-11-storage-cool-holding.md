# Stage 11 — Storage: ideal conditions, rot by condition, spoilage to price

Verdict: **Fully functional (source-verified).**

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `hold_produce`, `get_storage_status`/`get_inventory` holding window readout |
| Reachable | PASS | any pumpkin lot; temperature/RH are caller readings within physical bounds |
| Executed | PASS | `storage.ts` `hold_produce` records `holdingTempC`/`holdingRhPct`; Night `advanceStoredCropQuality` (`agronomy.ts:2401`) prices the produce window |
| Effective | PASS | `produceHoldingLoss` applies 168–336 h window, chill <10 °C (up to 30% named `chillingPct`), heat >13 °C, dry <70% RH, wet >75% RH; grading `chilled`/`rotted`; spoilage multiplies lot `valueCents` |
| Observable | PASS | status publishes window, elapsed/exceeded, projected loss and grade, safe temp/RH |
| Settled | PASS | `valueCents` shrinks via `keep`; `settledLotPriceCents` min-caps payable against the grade-adjusted quote; quantity not duplicated |
| Repeatable | PASS | idempotent by elapsed ordinal; no double-charge |

## Complete trace

- Profile: `grain-handling.json` pumpkin line — 10–13 °C, 70–75% RH, 168–336 h.
- Readout: `crop-quality.ts#produceHoldingDays` (336/24 = 14 days), `produceHoldingWindowStatus`; `observe-views-slices.ts` publishes `holdingWindowDays`/`holdingWindowExceeded`.
- Night writer: `crop-quality.ts#advanceStoredCropQuality` produce branch (lines 1475-1522): `produceHoldingLoss` → `lossPct`, `grade` (`chilled`/`rotted`), `chillingPct`; `keep = (1 − loss)/(1 − prev)`; shrinks `valueCents`; bruise floor; `chillingPct` persisted.
- Chilling: `PUMPKIN_CHILLING_INJURY_MAX_C = 10`; `chillingPct = clamp((10 − tempC) × 4 × timeFactor, 0, 30)`; grade `chilled` (haircut 0.25) whenever `tempC < 10`.
- Spoilage to price: `settledLotPriceCents` reads `lot.valueCents` (already shrunk) and `storageQuality` caps (min of settled and grade-adjusted quote; `rootStorageSettlementDock`).
- Not grain-bin only: `mycotoxinRiskIndex` is not triggered for produce (no safe-storage moisture / wetHoldingHours 0), so myco risk is irrelevant; `binMixingSpoilageShare` and `siloHeatingRisk` do not apply.

## Outstanding

- No runtime probe.

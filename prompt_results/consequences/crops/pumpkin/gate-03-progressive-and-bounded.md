# Gate 3 — Progressive and bounded

Verdict: **Partially functional**.

Frost, chilling injury and warm/wet rot progress with elapsed exposure under explicit clamps and integer pounds; two prompted progressions do not: produce holding decay stops after 14 days, and the Oct 1–20 harvest-window delay is not priced on a produce-specific curve.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `hold_produce` (temperature/RH), `harvest_field` outside the window, `spray_field` at bloom. |
| Handler | `hold_produce` calls `produceHoldingLoss` to project (does not mutate), then Night `advanceStoredCropQuality` mutates. |
| Engine mutation | `produceHoldingLoss`: `base = min(1, hours/336) * 0.22`; `chill` and `heat` scaled by `timeFactor = min(1, hours/48)`; `chillingPct = clamp((10 - tempC) * 4 * timeFactor, 0, 30)`; `lossPct = clamp(base + chill + heat + dry + wet, 0, 0.85)`. `pumpkinFrostInjuryPct`: `min(40, nights * 4)`. |
| Scheduler / Night caller | Night holding pass in `engine/agronomy.ts` calls `advanceStoredCropQuality` with `completedClock`, structures and state. |
| Persisted state | `storageQuality.storageLossPct`, `storageQuality.chillingPct`; `lot.grade` (`chilled`, `rotted`); `lot.valueCents` scaled by `keep = (1 - loss)/(1 - priorLoss)`. |
| Observation / alert | `get_storage_status` exposes `produceHoldingWindowStatus` (elapsed vs 14-day max) and `storageQuality`; no alert at expiry. |
| Recovery action | `hold_produce` re-records temperature and resets the clock only when no earlier `storedDay` exists; once set, `storedYearIndex/storedDay` persists. `process_harvest_lot` sorts. |
| Buyer / disposal gate | `settledLotPriceCents` applies `GRADE_DISCOUNTS` for `chilled` (0.25) and `rotted` (0.40); `rotted` is refused by `lotGradeHoldQuarantineBlock`. |
| Ledger / NAV settlement | Holding decay reduces `lot.valueCents` in place (NAV) with no ledger posting; disposal posts `losses`/`cash`. |
| Source symbols and evidence class | `engine/crop-quality.ts#produceHoldingLoss`, `#advanceStoredCropQuality`, `#produceHoldingWindowStatus`, `#pumpkinFrostInjuryPct`, `#pumpkinFrostGradeCeiling`; `catalog/data/grain-handling.json` (pumpkin `short_term_holding_hours` 168–336, `safe_storage_temperature_c` 10–13, RH 70–75) (source-verified / committed-artifact). |

## Bounds

- **Frost injury:** 4 points per sub −1 °C night in the 14-day pre-harvest window, ceiling 40 (grade ceiling `C` at ≥25, `B` at ≥10).
- **Chilling:** `chillingPct` ceiling 30; the hold-time factor saturates at 48 h.
- **Warm/wet base rot:** ceiling 0.22 at 336 h (14 days); time factor saturates after 14 days (F-07).
- **Quantity/value:** every lot mutation multiplies by `(1 - loss)/(1 - priorLoss)` and rounds to integer cents/pounds.

**Verdict: Partially functional.**

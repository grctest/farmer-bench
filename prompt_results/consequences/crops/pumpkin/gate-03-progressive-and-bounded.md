# Gate 3 — Progressive and bounded (pumpkin)

Verdict: **Partially functional** (source-verified; not re-probed).

Holding rot/chilling, frost fruit-injury and the post-harvest shelf life all progress with elapsed exposure under explicit clamps and integer pounds/cents. One progression is not monotone: post-maturity frost memory is a 14-day rolling window rather than a persisted cumulative injury.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `hold_produce` (records conditions), `harvest_field` (settles frost injury), `end_day`/phase clock (elapsed time), `process_harvest_lot` (graded life). |
| Registration/availability predicate | Phase-only; `hold_produce` M/A/E, `harvest_field` `*`. |
| Handler | `tools/registry/storage.ts#hold_produce`; `createHarvestWorkOrder`; post-harvest line handler. |
| Engine mutation | `crop-quality.ts#produceHoldingLoss`, `#advanceStoredCropQuality`, `#pumpkinFrostInjuryPct`, `#pumpkinFrostGradeCeiling`; `postharvest.ts#advancePostharvestNight`. |
| Scheduler/Night caller | `engine/agronomy.ts:2194-2201` (Night holding and root-frost passes); `engine/market-system.ts` (co-stored stamps); `postharvest.ts#advancePostharvestNight` in the shared Night pass. |
| Persisted state | `storageQuality.storageLossPct` (0–1), `chillingPct` (0–30), lot `valueCents`, lot `grade`; `harvestReport.frostInjuryPct`; `gradedShelfLifeDays`. |
| Observation/alert | Storage slice (`storageLossPct`, `holdingTempC`, `holdingRhPct`, `holdingWindowExceeded`); field frost alert. |
| Recovery action | Re-record holding conditions (`hold_produce`), sell, process on a line, donate, dispose. |
| Buyer/disposal gate | `settledLotPriceCents` applies the persisted grade; `gradedLotSaleGate` blocks expired graded lots. |
| Ledger/NAV settlement | Value write-down reaches `computeNav` through `lot.valueCents`; expired graded lots post a `losses`/`inventory` write-down. |
| Exact source symbols | `crop-quality.ts#produceHoldingLoss` (798-847); `#advanceStoredCropQuality` (1410-1452); `#pumpkinFrostInjuryPct` (2166-2173); `#pumpkinFrostGradeCeiling` (2176-2183); `postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199). |
| Evidence class | source-verified |

## Progressive curves and clamps

| Channel | Formula (source) | Range | Notes |
|---|---|---|---|
| Holding base | `min(1, hours/336) × 0.22` | 0–0.22 | Catalog window 168–336 h (7–14 days). Reaches the 0.2 `rotted` grade at ~305 h (~12.7 days) even at ideal temperature. |
| Chilling | `min(0.3, (10 − tempC) × 0.04) × min(1, hours/48)` | 0–0.30 | Requires recorded temp < 10 °C. |
| Named pumpkin chilling share | `clamp((10 − tempC) × 4 × timeFactor, 0, 30)` | 0–30 % | Persisted as `chillingPct`; drives `effectiveGradeForLot → 'chilled'`. |
| Heat | `min(0.35, (tempC − 13) × 0.03) × timeFactor` | 0–0.35 | Above the 13 °C profile max. |
| Dry/wet RH | `min(0.15/0.25, …) × timeFactor` | 0–0.25 | Against 70–75 % RH. |
| Total holding loss | `clamp(base + chill + heat + dry + wet, 0, 0.85)` | 0–0.85 | One persisted record; bruise/chilling floor is monotone (`max(outcome, bruiseFloor, priorChilling)`). |
| Frost fruit-injury | `4 × sub −1 °C nights`, cap 40 | 0–40 % | Quantity factor `1 − injury/100`, value factor `1 − min(0.3, injury/100 × 0.75)`, grade ceiling B at ≥10, C at ≥25. |
| Post-harvest graded life | 7 days, then `SHELF_LIFE_SPOILAGE_SHARE` write-down | one step | Dated at the grading pass. |

## Where the progression is not monotone

- The frost fruit-injury is recomputed at harvest from the **last 14 days of seeded weather** (`crop-completion-harvest.ts:790-799`; zoned `crop-zone-commit.ts:408-432`), not from a persisted cumulative injury. A frosted mature stand harvested more than 14 days after the last freezing night prices zero injury, so the loss heals with waiting. `stand.frostDamagePct` is persisted but is written only while the stage is non-mature and is overwritten by the latest frost, so it is neither cumulative nor read by harvest. See finding F-05.
- The produce holding grade can move from `rotted` back to `chilled` if a rotted lot is later held below 10 °C (`outcome.grade = chilled ? 'chilled' : …`), although `storageLossPct` and the value loss stay. This is a label monotonicity defect, not a value restoration.

Both progressions are integer-safe: quantities are pounds rounded by `harvestToInventory`, value is integer cents, and the storage loss is a bounded share.

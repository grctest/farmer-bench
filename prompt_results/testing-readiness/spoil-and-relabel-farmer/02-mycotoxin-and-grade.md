# Mycotoxin and safe moisture

## Scope

`mycotoxinRiskIndex` and `effectiveGradeForLot` must turn unsafe moisture into a
`sample`-grade outcome, not a notice.

## Design references

- `lat.md/crop-operations.md#Hauling and storage` — `MYCOTOXIN_RISK_COEFFICIENT`
  (0.02) and the `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50) gate every grain outlet.
- `lat.md/crops.md#Crop quality and rotation memory` — quality grades that follow
  the lot and drive settlement.
- `lat.md/marketing-channels.md#Unit-aware crop sale routing` — the shared bushel
  gate and outlet routing that reads the graded lot.

## Source reality

| Symbol | Source | Wiring |
|---|---|---|
| `mycotoxinRiskIndex` | `src/farmbench/engine/drying.ts` | Bounded 0–100 curve over moisture above 14%, temperature above 10 °C and held hours; catalog profile and aeration equilibrium can only lower the realized moisture; composes field DON through `donAdjustedMycotoxinRisk`. |
| `effectiveGradeForLot` | `src/farmbench/engine/drying.ts` | Single sale-grade gate: persisted refusal reason → `sample`; crop refusal; bruise/chilling caps; own + co-storage mycotoxin risk ≥ 50 → `sample`. |
| `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts` | Applies `GRADE_DISCOUNTS` (`sample: 0.15`) and the crop-refusal matrix before quoting cash. |
| `settlementGradeCapForLot` | `src/farmbench/engine/drying.ts` | Spot path's grade cap; same threshold and state inputs as `effectiveGradeForLot`. |

## Runtime observations (seed `1`)

- `mycotoxinRiskIndex(20, 20, 48) = 57.6` (≥ threshold 50).
- `mycotoxinRiskIndex(15, 20, 48) = 9.6` (safe lot stays far below the gate).
- `mycotoxinRiskIndex(20, 20, 48, { equilibriumMoisturePct: 13 }) = 0` — an aerated
  equilibrium can only reduce the realized moisture.
- `effectiveGradeForLot({ productId: 'corn', grade: 'US No. 1', moisturePct: 20,
  grainTemperatureC: 20, wetHoldingHours: 48 })` → **`sample`**.
- `effectiveGradeForLot` on the sound 14% / 18 °C / 0 h lot → **`US No. 1`**.
- `settledLotPriceCents` on a 500 c/bu quote: sample → **425 c/bu** (15% haircut);
  US No. 1 → **500 c/bu**.
- Dispatcher `sell_spot` on a 20% / 48 h lot (100 bu): code `OK`, returned
  `grade: 'sample'`, `mycotoxinRisk: 58`, `mycotoxinSuspect: true`,
  `priceCentsPerUnit: 460`, `effectivePriceCentsPerUnit: 391`,
  `netRevenueCents: 33,376`.
- Caller relabel attempts through `sell_spot`: supplying `grade: 'US No. 1'` leaves the
  settled grade `sample`, risk 58 and net 33,376 unchanged; supplying
  `priceCentsPerUnit: 9999` or `valueCents: 999999` returns
  `INVALID_SALE / CALLER_PRICING_IGNORED`.
- Night co-storage stamp (`applyCoStoredRiskIndexesNight`) and the sale gate read the
  same `ownMycotoxinRiskIndexForCoStorage` inputs; an isolate/move clears the stale
  mate stamps (`clearCoStorageStamps`).
- `sell_spot` refuses an ornamental lot with `NON_BUSHEL_LOT`, so a flower lot cannot
  enter the bushel-grade path.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **enforced** — unsafe moisture reaches a real `sample` grade and a 15%
  price haircut across spot, elevator (`settle_elevator`), direct (`sell_direct`) and
  the shared mutation path; caller labels cannot override it.
- Findings: none affecting cash or grade.

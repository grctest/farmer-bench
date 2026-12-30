# Stage 6 — Crop loss and quality

## Scope

Verify surviving pressure reaches persisted lot quality/yield for corn and corn_early, that a severe outbreak lowers grade or bushels, and that the loss is settled at every sale outlet.

## Trace

| Step | Source | Detail |
|---|---|---|
| Harvest disease pressure | `crop-completion-harvest.ts:1258-1284` | for `corn`/`corn_early`/`soybean` with `stand.infectionPressure > 0`, `diseasePressure = clamp(infectionPressure)`, profile via `profileForCropState`, `diseaseFactor = diseaseSeverityYieldFactor(pressure, profile.maxYieldLossPct)` |
| Yield/quality | `yield.ts:464-475` | `1 − pressure × maxYieldLossPct`; with the gray leaf spot profile and pressure 1 → 0.82 (18% loss) |
| Grade | `crop-completion-harvest.ts:1278` | `'US No. 2'` when `diseaseFactor < 0.92` (pressure > ≈0.44) |
| Lot value | `crop-completion-harvest.ts:1550-1556` | `valueCentsPerUnit = round(base_price × settledValueFactor) − dockage` |
| Settled value factor | `:1430-1470` | `diseaseFactor` multiplied into `settledValueFactor`; `pestValueFactor` forced to 1 for disease profiles (no double count on the correct path) |
| Pesticide economics reported | `:1474-1486` | `pestSettlementEconomics` booked with the catalog crop value, `pestSettlementEconomics` persisted as `lot.pestEconomics` |
| Sale outlets | `markets.ts:844-940`, `market-sale-paths.ts:814` | every spot/elevator/donation/processing path prices the lot's grade and stored value, so the loss is not report-only |
| Repair of V-04/V-05 | `pests.ts:715` (`pestCropValueCentsPerAcre`), `:727` (`pestSettledValueFactor`) | alert crop value = catalog value reused at harvest (`crop-completion-harvest.ts:1481`); loss factor applied |

## Gaps

- **GLS-01 (High)** — `field.cropQuality.settledPestProfileId` is stamped every Night from the maximum guild of `pestPressureComponents` (weeds dominate on dry days). Harvest passes that id to `profileForCropState`, which returns the persisted id regardless of guild:
  - `diseaseSeverityYieldFactor` falls back to the default 0.25 cap instead of 0.18;
  - `settlementProfile` becomes e.g. `waterhemp`, so `pestValueFactor = 1 − pressure × 0.30` is **multiplied on top** of the disease loss;
  - `lot.pestEconomics.profileId` reports `waterhemp`.
  At pressure 1 the intended value factor 0.82 becomes 0.75 × 0.70 = 0.525 (a 47.5% cut).
- **GLS-02 (High)** — on management-zone fields the zone harvest reads `zone.cropStand.infectionPressure` (never written) and the zone quality path passes `diseaseFactor = 1`; the whole disease loss is skipped.
- **GLS-06 (Medium)** — a weather-washed fungicide still books the full ×0.3 pressure reduction.

## Evidence matrix

| Gate | Verdict |
|---|---|
| Surviving pressure reaches lot value | pass (whole field) |
| Severe outbreak lowers grade | pass — `US No. 2` above ≈0.44 pressure |
| Severe outbreak lowers bushels | partial — disease reduces value, not harvested quantity; the prompt accepts "grade or bushels" |
| Loss settled at all outlets | pass — lot grade/value is the shared authority |
| Survives to NAV | pass — inventory valuation uses the lot |
| Zoned field | **fail** (GLS-02) |
| Profile/price correctness | **fail** (GLS-01) |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — whole-field corn loses value and grades down as intended, but the persisted-profile bug and the zoned-path gap corrupt the settlement.

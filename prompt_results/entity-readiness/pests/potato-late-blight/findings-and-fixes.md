# Potato late blight - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Prior-run ids are preserved where the independently re-derived finding matches; every status is re-verified in current source.

---

## PB-1 - Two parallel blight pressure models; settlement ignores the profile (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-quality.ts:63-102` (`potatoBlightPressure`), persisted `src/farmbench/engine/agronomy.ts:1513-1525`/`:1539-1542`; settlement `crop-quality.ts:913-949` and `:2000-2034`; profile path `src/farmbench/engine/pests.ts:422` via `src/farmbench/engine/crop-zones.ts:1931`/`:1947`.
- **Why it matters:** the published 7.2/29 °C band, 320 degree-days and 10 h wetness never determine potato grade or value. The harvest overlay, protectant window and cure read `potatoBlightPressure`, which uses a 10-30 °C mean envelope and `precipMm/4`. Tuning the profile does not move settlement.
- **Exact fix:** derive `potatoBlightPressure` thermal/wetness terms from `pestDegreeDaysForDay`/`leafWetnessHours`/`diseaseInfectionPressure` with `PEST_PROFILES['potato_late_blight']` (via `profileForCropState`), or make the harvest branch prefer the profile-based `stand.infectionPressure`; consume `maxYieldLossPct` in `potatoBlightTimingAdjustment`.
- **Positive regression:** at fixed weather, a stand with higher profile degree days settles a lower grade/value monotonically.
- **Negative regression:** a cold dry stand settles no blight loss.

---

## PB-2 - `grain_fill` in potato susceptible stages (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:435`; stage alias documented at `src/farmbench/tools/registry/observability.ts:1988`.
- **Why it matters:** schema/doc drift; harmless but confuses stage-gating reasoning.
- **Exact fix:** keep the canonical id and document the tuber-bulking alias in the profile comment (renaming would break the observation alias).
- **Positive regression:** a grain_fill potato observation still resolves to the blight profile.
- **Negative regression:** no new stage id is introduced.

---

## PB-3 - `pestEconomics` reported but not applied for disease (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1242-1250` (`pestValueFactor = 1` for disease), stamp `:1277-1286` and `:1468`.
- **Why it matters:** the lot reports a preventable-loss block whose factor is not applied (blight loss comes from `diseaseFactor`), so a reader can mistake the report for the settled amount.
- **Exact fix:** label the disease block `applied: false` (or omit it).
- **Positive regression:** the report marks the block advisory.
- **Negative regression:** non-disease profiles keep an applied block.

---

## PB-4 - Live threshold alert prices a constant crop value (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:4426` (`pestObservationAlerts(state)`), fallback `src/farmbench/engine/pests.ts:593` (`100_000`).
- **Why it matters:** potato crop value is 660,000¢/acre, so the alert threshold is `4200/(100000*0.5*0.7)=0.12` instead of `0.018`, a 6.6x delay before the alert names a treatment that clearly pays.
- **Exact fix:** thread the catalog through `ObservationOptions`/`buildObservationContext` and pass it at `observe-views.ts:4426`.
- **Positive regression:** a potato alert computes its threshold from 660,000¢/acre.
- **Negative regression:** without a catalog the fallback is used and labelled.

---

## PB-5 - Scouting can name a provisional profile that never settles (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-advisory.ts:109-112` (`includeProvisional: true`) vs settlement `src/farmbench/engine/pests.ts:544-546`.
- **Why it matters:** at emergence PVY matches while late blight does not, so the scout card can name a disease with no settlement consequence (`pests.ts:437-441` explicitly does not claim PVY grade effects).
- **Exact fix:** label provisional profiles in the scouting output.
- **Positive regression:** the card marks PVY/blackleg estimate-only.
- **Negative regression:** late blight remains primary at flowering.

---

## NEW-01 - Nightly blight write replaces the persisted pest profile (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:1539-1542` (`cropQuality: fieldCropQuality('potato', blightPressure)` replaces the record) vs the stamp merge `:2020-2034`.
- **Why it matters:** once a potato stand is `mature` no profile is susceptible, so each Night write drops `settledPestProfileId` stamped earlier; the harvest pest-economics block then disappears (PB-3) and chemistry weed pricing loses the profile.
- **Exact fix:** `cropQuality: { ...field.cropQuality, ...fieldCropQuality('potato', blightPressure) }`.
- **Positive regression:** a mature Night tick keeps `settledPestProfileId: 'potato_late_blight'`.
- **Negative regression:** a field with no stamp gains none, and `blightPressure` still refreshes.

---

## PB-6 - Treatment cost 4,200¢/acre is not what a spray charges (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:432` (profile cost), `src/farmbench/engine/crop-operations.ts:932-971` (product value posted), `src/farmbench/catalog/data/products/crop_protection.json:46-53` (`fungicide-blight` 4,800¢/L), `src/farmbench/engine/application-constraints.ts:754-768` (max 1.2 L/ac).
- **Why it matters:** a full-rate labelled potato pass costs up to 5,760¢/acre of product (plus machinery) while the alert, threshold and settlement stamp use 4,200. The advisory payback is optimistic relative to the real pass.
- **Exact fix:** charge the profile application cost on matching `spray_field` completions, or feed the realized catalog cost into `pestTreatmentDecision`/`pestSettlementEconomics`.
- **Positive regression:** the potato treatment decision and the ledger agree on per-acre cost.
- **Negative regression:** a zero-rate or cancelled order posts nothing.

---

## PB-7 - Cure-model blight pressure ignores leaf wetness and dew (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-quality.ts:83` (`moisture = precipMm/4`) vs `src/farmbench/engine/pests.ts:797-801` (dew hours).
- **Why it matters:** on a humid rainless day the profile path can report high infection pressure while `potatoBlightPressure` stays near zero (rotation only), and the persisted harvest pressure is the cure-model number. The two authorities disagree on the same weather.
- **Exact fix:** include `leafWetnessHours` (or humidity-derived dew) in the moisture term, clamped to 1.
- **Positive regression:** a dew-heavy dry day raises potato blight pressure above the rotation-only floor.
- **Negative regression:** a dry cold day stays at zero.

---

## PB-8 - Advised spray window outlives the potato label stage window (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1271-1281` (window to flowering + 14) vs `src/farmbench/engine/application-constraints.ts:761-762` (`fungicide-blight` window vegetative-flowering, cut-off flowering).
- **Why it matters:** under strict label policy the potato-specific product is refused for the tail of the window the alert advertises; only the generic fungicide remains usable.
- **Exact fix:** align the window's end with the label stage cut-off, or state the alternative product in the alert data.
- **Positive regression:** the alert never recommends an unsprayable product/stage pair.
- **Negative regression:** the pre-flowering window is unchanged.

---

## PB-9 - Daily blight quality multiplier exceeds the published max loss (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-quality.ts:106-109` (`1 - 0.6*pressure`, floor 0.4) vs `pests.ts:434` (`maxYieldLossPct: 0.5`).
- **Why it matters:** at full pressure the daily quality channel applies a 60% loss, above the profile's published 50% maximum. The seasonal mean dilutes it, but the per-day band is not the published band.
- **Exact fix:** derive the coefficient from `maxYieldLossPct` (e.g. `1 - maxYieldLossPct*pressure`).
- **Positive regression:** the per-day floor is 0.5 at full pressure.
- **Negative regression:** the zero-pressure value stays 1.

---

## PB-10 - Potato outlet grade matrix is advisory at settlement (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-quality.ts:2364-2380` (`POTATO_GRADE_OUTLET_ROWS`), consumer `src/farmbench/tools/registry/markets-specialty.ts:1603-1627` (`potatoGradeAdvisory` only).
- **Why it matters:** the published matrix says a processor refuses `sample` potatoes, but settlement proceeds and only reports the advisory. `effectiveGradeForLot` still applies the generic gate, so no money is minted, but the advertised outlet rule is not enforced.
- **Exact fix:** apply the row as a price/refusal gate in the specialty settlement (or document it as advisory in `lat.md`).
- **Positive regression:** a `sample` potato lot is refused at a processor.
- **Negative regression:** `US No. 1` pays the same as today.

---

## Summary

| Finding | Severity |
|---|---|
| PB-1 | Medium |
| PB-2 | Low |
| PB-3 | Low |
| PB-4 | Medium |
| PB-5 | Low |
| NEW-01 | Low |
| PB-6 | Medium |
| PB-7 | Medium |
| PB-8 | Low |
| PB-9 | Low |
| PB-10 | Low |

Counts: 0 Critical, 0 High, 4 Medium, 7 Low. Runtime was not re-probed.

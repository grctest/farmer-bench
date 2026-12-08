# Fusarium head blight (`fusarium_head_blight`) — findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**. Severity per the brief's rubric.

---

## FB-1 — Winter wheat head-blight never reaches `mycotoxinRiskIndex`

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:973-978` (`donRiskPct` and `fusariumRejected` set only when `crop.id === 'barley'`); consumer `src/farmbench/engine/drying.ts:918` (`mycotoxinRiskIndex` reads `donRiskPct`).
- **Why it matters:** the mycotoxin authority and its docs claim a cool dry bin cannot hide head-blight risk. For winter wheat, no `donRiskPct` is stamped on the lot, so `mycotoxinRiskIndex(lot.moisturePct, …, {donRiskPct})` has nothing to raise the floor with. A high-pressure unsprayed winter-wheat head-blight season can pass with a mycotoxin index of near zero. This is a food-safety/compliance gap and contradicts the single-authority design (`crop-quality.ts:1871`, `donAdjustedMycotoxinRisk`).
- **Exact fix:** in the `winter_wheat || barley` branch, set `donRiskPct = Math.round(diseasePressure * 100)` for both crops (not only barley), and stamp it on the lot (`crop-completion-harvest.ts:1329` already carries it when defined). Keep `fusariumRejected`/malting logic barley-only if desired.
- **Regression scenario (positive):** winter wheat harvested at `diseasePressure = 0.6` yields a lot with `donRiskPct ≈ 60` and a raised `mycotoxinRiskIndex` at sale.
- **Regression scenario (negative):** winter wheat with dry heads (`diseasePressure = 0`) keeps no `donRiskPct` and a zero mycotoxin floor contribution.
- **Re-verified:** `crop-completion-harvest.ts:973-978` (barley-only stamp), `:1329` (lot carries it), `drying.ts:918-960`, `crop-quality.ts:2641-2662` (source-verified).
- **Fix assessment:** valid as written.

---

## FB-2 — No crop-bound fungicide window for winter wheat

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1250-1282` (`CROP_SPRAY_WINDOWS` lacks `winter_wheat`).
- **Why it matters:** `fusarium_head_blight` hosts winter wheat, and the harvest branch protects it, but the agent gets a flowering fungicide-window alert only for barley. Winter wheat head-blight spray timing is a hidden prerequisite.
- **Exact fix:** add a `winter_wheat` rule (`profileId:'fusarium_head_blight'`, `enablingTool:'spray_field'`, flowering-relative window, `actionPressure` from the profile's `actionThreshold`). Update `CROP_SPRAY_WINDOWS`'s keyed type accordingly.
- **Regression scenario (positive):** winter wheat at flowering with pressure ≥ threshold raises a window alert with a `deadlineDay`.
- **Regression scenario (negative):** outside the window or below threshold → no alert.
- **Re-verified:** `pests.ts:1237-1282` (rule type and `CROP_SPRAY_WINDOWS` still lack `winter_wheat`), `observe-alerts.ts:1292-1299` (source-verified).
- **Fix assessment:** valid; the keyed type at `pests.ts:1238` must be widened with the entry.

---

## FB-3 — The profile's 0.3 max loss is not consumed by settlement

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-quality.ts:1973-1988` (`fusariumTimingAdjustment` hardcodes value factors and grade thresholds, independent of `PEST_PROFILES['fusarium_head_blight'].maxYieldLossPct`).
- **Why it matters:** the audit prompt expects the 0.3 maximum loss to price the head-timing settlement. In reality the curve is fixed (`1+0.05(1-p)`, `0.7-0.1p`, `0.88`, `0.6`) and never reads the profile, so changing the profile's max loss has no settlement effect. The published band and the applied band can diverge.
- **Exact fix:** pass `profile.maxYieldLossPct` into `fusariumTimingAdjustment` (or derive the untreated value factor as `1 - pressure*maxLoss`) so the profile is the single source of truth.
- **Regression scenario (positive):** raising `maxYieldLossPct` lowers the harvest value factor monotonically at fixed pressure.
- **Regression scenario (negative):** a zero-pressure harvest is unaffected by the profile value.
- **Re-verified:** `crop-quality.ts:1964-1989` (source-verified) - the curve still hardcodes `1+0.05(1-p)`, `0.7-0.1p`, `0.88` and `0.6` and never reads the profile.
- **Fix assessment:** valid as written.

---

## [INVALIDATED] FB-4 — Harvest-stage profile gate can drop the pest-economics report

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1235-1253` (`settlementProfile` via `profileForCropState` with `stand.stage`).
- **Why it matters:** `fusarium_head_blight.susceptibleStages = ['flowering']`; at `mature` harvest `settlementProfile` is usually undefined unless stamped, so `pestEconomics` is omitted from the report even though the timing loss was applied. Reporting inconsistency, not a loss miss.
- **Exact fix:** for the report, allow the persisted/season profile (or compute the economics from the same profile used by the branch).
- **Regression scenario (positive):** a mature wheat harvest with head-blight history still reports pest economics.
- **Regression scenario (negative):** a clean crop reports none.
- **Invalidation:** already fixed. `crop-completion-harvest.ts:1235-1244` passes
  `field.cropQuality.settledPestProfileId`, and `pests.ts:539-543` returns the
  persisted profile before the stage gate; `agronomy.ts:2059-2073` stamps it
  every Night during flowering. The report is therefore produced when a
  head-blight stand was settled, not dropped by the mature-stage gate.

---

## FB-5 — Live pest alert uses a constant crop value

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:3428` (`pestObservationAlerts(state)` without catalog); fallback `src/farmbench/engine/pests.ts:593`.
- **Why it matters:** the crop-specific value fix (V-04) does not reach the live observation call, so thresholds use `100_000` regardless of crop.
- **Exact fix:** thread the catalog through `ObservationOptions`/`buildObservationContext` and pass it here.
- **Regression scenario (positive):** a live alert for barley uses the barley crop value.
- **Regression scenario (negative):** absent catalog, the fallback is used and labelled.
- **Re-verified:** `observe-views.ts:3428` still calls `pestObservationAlerts(state)`
  without a catalog; fallback at `pests.ts:593` (source-verified).
- **Fix assessment:** valid; same fix as `potato-late-blight/PB-4` - thread the
  catalog once rather than patching each report separately.

---

## New findings (enhancement pass)

## NEW-01 — Head-spray protection is not reflected in DON risk

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:973-978`
  (`donRiskPct = Math.round(diseasePressure * 100)` regardless of
  `sprayedAtHead`); `src/farmbench/engine/crop-quality.ts:1912-1917`,
  `:1864` (`MALTING_DON_REJECT_RISK_PCT = 50`); sale cap
  `src/farmbench/engine/market-sale-paths.ts:509-511`.
- **Why it matters:** a fungicide booked at heading protects grade and value
  through `fusariumTimingAdjustment`, but the DON risk stamped on the lot is the
  raw pressure. At pressure ≥ 0.5 the lot is still rejected to feed/sample for
  DON even after a timely 2,400¢/acre spray, so the spray's advertised benefit
  does not reach the toxin authority.
- **Exact fix:** pass `sprayedAtHead` into the DON computation and apply the
  profile's `treatmentEfficacy` to the pressure used for `donRiskPct`
  (for example `donRiskPct = round(diseasePressure * (1 - efficacy * protectedShare) * 100)`),
  keeping the unsprayed value unchanged.
- **Positive regression scenario:** sprayed barley at `diseasePressure = 0.6`
  yields `donRiskPct` below 50 and stays malting-eligible; unsprayed at the
  same pressure yields 60 and is rejected.
- **Negative regression scenario:** a dry head with zero pressure keeps no
  DON contribution whether sprayed or not.

---

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| FB-1 | Confirmed (High) | `crop-completion-harvest.ts:973-978`, `drying.ts:918-960` |
| FB-2 | Confirmed (Medium) | `pests.ts:1237-1282`; no winter-wheat window |
| FB-3 | Confirmed (Medium) | `crop-quality.ts:1964-1989` |
| FB-4 | Invalidated | persisted profile threaded at `crop-completion-harvest.ts:1240-1242` |
| FB-5 | Confirmed (Low) | `observe-views.ts:3428`, `pests.ts:593` |
| NEW-01 | New (Medium) | DON ignores head-spray protection |

Counts: confirmed 4, corrected 0, invalidated 1, new 1 (superseded 0,
needs-runtime 0). Runtime was not re-probed.

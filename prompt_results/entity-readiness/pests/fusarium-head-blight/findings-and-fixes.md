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

---

## FB-2 — No crop-bound fungicide window for winter wheat

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1250-1282` (`CROP_SPRAY_WINDOWS` lacks `winter_wheat`).
- **Why it matters:** `fusarium_head_blight` hosts winter wheat, and the harvest branch protects it, but the agent gets a flowering fungicide-window alert only for barley. Winter wheat head-blight spray timing is a hidden prerequisite.
- **Exact fix:** add a `winter_wheat` rule (`profileId:'fusarium_head_blight'`, `enablingTool:'spray_field'`, flowering-relative window, `actionPressure` from the profile's `actionThreshold`). Update `CROP_SPRAY_WINDOWS`'s keyed type accordingly.
- **Regression scenario (positive):** winter wheat at flowering with pressure ≥ threshold raises a window alert with a `deadlineDay`.
- **Regression scenario (negative):** outside the window or below threshold → no alert.

---

## FB-3 — The profile's 0.3 max loss is not consumed by settlement

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-quality.ts:1973-1988` (`fusariumTimingAdjustment` hardcodes value factors and grade thresholds, independent of `PEST_PROFILES['fusarium_head_blight'].maxYieldLossPct`).
- **Why it matters:** the audit prompt expects the 0.3 maximum loss to price the head-timing settlement. In reality the curve is fixed (`1+0.05(1-p)`, `0.7-0.1p`, `0.88`, `0.6`) and never reads the profile, so changing the profile's max loss has no settlement effect. The published band and the applied band can diverge.
- **Exact fix:** pass `profile.maxYieldLossPct` into `fusariumTimingAdjustment` (or derive the untreated value factor as `1 - pressure*maxLoss`) so the profile is the single source of truth.
- **Regression scenario (positive):** raising `maxYieldLossPct` lowers the harvest value factor monotonically at fixed pressure.
- **Regression scenario (negative):** a zero-pressure harvest is unaffected by the profile value.

---

## FB-4 — Harvest-stage profile gate can drop the pest-economics report

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1235-1253` (`settlementProfile` via `profileForCropState` with `stand.stage`).
- **Why it matters:** `fusarium_head_blight.susceptibleStages = ['flowering']`; at `mature` harvest `settlementProfile` is usually undefined unless stamped, so `pestEconomics` is omitted from the report even though the timing loss was applied. Reporting inconsistency, not a loss miss.
- **Exact fix:** for the report, allow the persisted/season profile (or compute the economics from the same profile used by the branch).
- **Regression scenario (positive):** a mature wheat harvest with head-blight history still reports pest economics.
- **Regression scenario (negative):** a clean crop reports none.

---

## FB-5 — Live pest alert uses a constant crop value

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:3428` (`pestObservationAlerts(state)` without catalog); fallback `src/farmbench/engine/pests.ts:593`.
- **Why it matters:** the crop-specific value fix (V-04) does not reach the live observation call, so thresholds use `100_000` regardless of crop.
- **Exact fix:** thread the catalog through `ObservationOptions`/`buildObservationContext` and pass it here.
- **Regression scenario (positive):** a live alert for barley uses the barley crop value.
- **Regression scenario (negative):** absent catalog, the fallback is used and labelled.

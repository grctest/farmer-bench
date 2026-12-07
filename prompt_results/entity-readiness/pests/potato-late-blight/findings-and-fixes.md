# Potato late blight (`potato_late_blight`) — findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**. Severity per the brief's rubric.

---

## PB-1 — Two parallel blight pressure models; the settlement driver ignores the profile

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** settlement `src/farmbench/engine/crop-quality.ts:63` (`potatoBlightPressure`) and `:1996` (`potatoBlightTimingAdjustment`), persisted at `src/farmbench/engine/agronomy.ts:1485-1514`; profile path `src/farmbench/engine/pests.ts:422` + `src/farmbench/engine/crop-zones.ts:1648`.
- **Why it matters:** the audited profile publishes 320 degree-days and a 10 h wetness threshold, but the potato harvest grade, protectant window and curing are driven by `potatoBlightPressure`, which uses a mean-temperature envelope (10–30 °C) and `precipMm/4` and never reads `PEST_PROFILES.potato_late_blight`. The profile-based `diseaseInfectionPressure` only feeds stand quality (and the fallback when `blightPressure` is absent). So tuning the profile has little effect on the settled blight outcome, and the "first-match infection path" is not the settlement authority.
- **Exact fix:** make `potatoBlightPressure` derive its thermal/wetness terms from `pestDegreeDaysForDay`/`leafWetnessHours`/`diseaseInfectionPressure` with `PEST_PROFILES['potato_late_blight']`, or feed the profile-based `stand.infectionPressure` into the potato harvest branch as the primary pressure (keep `potatoBlightPressure` only as a supplement). Ensure `maxYieldLossPct` is consumed by `potatoBlightTimingAdjustment`.
- **Regression scenario (positive):** a stand with `infectionPressure = 0.6` settles a lower potato grade/value than one at `0.1`, monotonically, with the profile's 0.5 max loss.
- **Regression scenario (negative):** a dry, cold stand settles no blight loss.

---

## PB-2 — `grain_fill` in potato's susceptible stages is semantically odd

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:435`.
- **Why it matters:** potato is a root/tuber crop; `grain_fill` is a grain stage label. It is harmless (broadens the susceptible window) but is schema/doc drift that can confuse stage-gating reasoning.
- **Exact fix:** replace with the actual late-season tuber-bulking stage name used by the crop's stage list, or document why the grain-fill label is reused.
- **Regression scenario (positive):** the profile matches the crop's real late-season stage.
- **Regression scenario (negative):** no unrelated stage is admitted.

---

## PB-3 — `pestEconomics` reported but not applied for disease

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1245-1253` (`pestValueFactor = 1` for disease), `:1280-1289`, `:1468`.
- **Why it matters:** the potato harvest report includes a pest-economics block whose value factor is intentionally not applied (blight loss comes from `diseaseFactor`). A reader can mistake the reported preventable loss for the settled amount.
- **Exact fix:** drop or label (`applied:false`) the disease pest-economics block in the report.
- **Regression scenario (positive):** the report marks the block advisory.
- **Regression scenario (negative):** non-disease profiles keep an applied block.

---

## PB-4 — Live pest alert uses a constant crop value

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:3428` (`pestObservationAlerts(state)` without catalog); fallback `src/farmbench/engine/pests.ts:593`.
- **Why it matters:** thresholds for the potato threshold alert use `100_000` rather than the potato crop value, so the alert threshold is decoupled from real crop value.
- **Exact fix:** thread the catalog through `ObservationOptions`/`buildObservationContext`.
- **Regression scenario (positive):** potato alert uses potato yield-ceiling × base price.
- **Regression scenario (negative):** fallback used and labelled when no catalog.

---

## PB-5 — Scouting can name a provisional profile that never settles

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-advisory.ts:109-112` (`includeProvisional:true`) vs settlement `src/farmbench/engine/pests.ts:544-546`.
- **Why it matters:** at `emergence`, late blight is not susceptible but `potato_pvy` is, so scouting can name PVY while settlement never uses it (PVY grade effects are explicitly "not claimed", `pests.ts:437-441`). The agent sees a disease name that cannot produce a settlement outcome.
- **Exact fix:** have scouting mark provisional profiles (`provisional:true`) in its output, or exclude them from the primary card while keeping them in an "estimates" section.
- **Regression scenario (positive):** the scout card labels PVY/blackleg as estimate-only.
- **Regression scenario (negative):** late blight remains the primary named profile at flowering.

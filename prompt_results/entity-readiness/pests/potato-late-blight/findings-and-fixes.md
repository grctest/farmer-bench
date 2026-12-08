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
- **Re-verified:** `crop-quality.ts:63-102` (`potatoBlightPressure` uses the mean-temperature envelope and `precipMm/4`, never the profile), `agronomy.ts:1485-1514` (Night persistence), `crop-quality.ts:1996-2030` (`potatoBlightTimingAdjustment`) (source-verified).
- **Fix assessment:** valid as written. Route the fix through the single profile authority (`profileForCropState`) so the potato settlement and the stand infection path cannot diverge again.

---

## PB-2 — `grain_fill` in potato's susceptible stages is semantically odd

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:435`.
- **Why it matters:** potato is a root/tuber crop; `grain_fill` is a grain stage label. It is harmless (broadens the susceptible window) but is schema/doc drift that can confuse stage-gating reasoning.
- **Exact fix:** replace with the actual late-season tuber-bulking stage name used by the crop's stage list, or document why the grain-fill label is reused.
- **Regression scenario (positive):** the profile matches the crop's real late-season stage.
- **Regression scenario (negative):** no unrelated stage is admitted.
- **Re-verified:** `pests.ts:435` (source-verified).
- **Improved fix:** do not rename the stage. `grain_fill` is the canonical
  machine stage for potato tuber bulking - `observability.ts:1988` documents
  "tuber initiation/bulking = vegetative/grain_fill (potato observation alias);
  vine kill = mature; canonical machine stage ids unchanged". Document the alias
  in the profile comment instead; regression: a potato observation at grain_fill
  still resolves to the blight profile, and no new stage id is introduced.

---

## PB-3 — `pestEconomics` reported but not applied for disease

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1245-1253` (`pestValueFactor = 1` for disease), `:1280-1289`, `:1468`.
- **Why it matters:** the potato harvest report includes a pest-economics block whose value factor is intentionally not applied (blight loss comes from `diseaseFactor`). A reader can mistake the reported preventable loss for the settled amount.
- **Exact fix:** drop or label (`applied:false`) the disease pest-economics block in the report.
- **Regression scenario (positive):** the report marks the block advisory.
- **Regression scenario (negative):** non-disease profiles keep an applied block.
- **Re-verified:** `crop-completion-harvest.ts:1245-1253` (`pestValueFactor = 1`
  for disease), `:1280-1289`, `:1468` (source-verified).
- **Scope note:** the block is only included when `settlementProfile` resolves
  and `diseasePressure > 0`; NEW-01 below shows the potato Night write usually
  clears the persisted profile at `mature`, so the block is often absent rather
  than misleading. The `applied:false` label is still the right fix when present.
- **Fix assessment:** valid as written.

---

## PB-4 — Live pest alert uses a constant crop value

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:3428` (`pestObservationAlerts(state)` without catalog); fallback `src/farmbench/engine/pests.ts:593`.
- **Why it matters:** thresholds for the potato threshold alert use `100_000` rather than the potato crop value, so the alert threshold is decoupled from real crop value.
- **Exact fix:** thread the catalog through `ObservationOptions`/`buildObservationContext`.
- **Regression scenario (positive):** potato alert uses potato yield-ceiling × base price.
- **Regression scenario (negative):** fallback used and labelled when no catalog.
- **Re-verified:** `observe-views.ts:3428`, `pests.ts:593`, `:682-683`
  (source-verified).
- **Fix assessment:** valid; same fix as `fusarium-head-blight/FB-5` - thread
  the catalog once in the observation context.

---

## PB-5 — Scouting can name a provisional profile that never settles

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-advisory.ts:109-112` (`includeProvisional:true`) vs settlement `src/farmbench/engine/pests.ts:544-546`.
- **Why it matters:** at `emergence`, late blight is not susceptible but `potato_pvy` is, so scouting can name PVY while settlement never uses it (PVY grade effects are explicitly "not claimed", `pests.ts:437-441`). The agent sees a disease name that cannot produce a settlement outcome.
- **Exact fix:** have scouting mark provisional profiles (`provisional:true`) in its output, or exclude them from the primary card while keeping them in an "estimates" section.
- **Regression scenario (positive):** the scout card labels PVY/blackleg as estimate-only.
- **Regression scenario (negative):** late blight remains the primary named profile at flowering.
- **Re-verified:** `field-work-advisory.ts:97-113` (`includeProvisional: true`),
  `pests.ts:544-546` (settlement excludes provisional) (source-verified).
- **Fix assessment:** valid; prefer labelling over removing, since the
  provisional profiles are useful scouting estimates.

---

## New findings (enhancement pass)

## NEW-01 — Nightly potato blight write discards the persisted pest profile

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:1511-1514`
  (`cropQuality: fieldCropQuality('potato', blightPressure)` replaces the whole
  record) versus `:2059-2073` (the profile stamp is merged back only when a
  profile settles that Night); consumers
  `src/farmbench/engine/crop-completion-harvest.ts:1235-1253` and
  `src/farmbench/engine/agronomy.ts:794-800`.
- **Why it matters:** once a potato stand reaches `mature`, every potato profile
  is excluded by `susceptibleStages`, so `settledProfile` is undefined and each
  Night tick rewrites `cropQuality` as `{cropId, blightPressure}` - dropping the
  `settledPestProfileId` stamped earlier. Harvest then resolves no settlement
  profile (losing the pest-economics record) and any chemistry weed order loses
  its profile-based pricing.
- **Exact fix:** merge instead of replace:
  `cropQuality: { ...field.cropQuality, ...fieldCropQuality('potato', blightPressure) }`.
- **Positive regression scenario:** after a mature-stage Night tick, a field
  that had `settledPestProfileId: 'potato_late_blight'` still carries it at
  harvest.
- **Negative regression scenario:** a field with no prior stamp gains none, and
  `blightPressure` is still refreshed every Night.

---

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| PB-1 | Confirmed (Medium) | `crop-quality.ts:63-102`, `agronomy.ts:1485-1514` |
| PB-2 | Confirmed (Low), improved fix | `pests.ts:435`; `observability.ts:1988` documents the stage alias |
| PB-3 | Confirmed (Low) | `crop-completion-harvest.ts:1245-1253`, `:1280-1289`, `:1468` |
| PB-4 | Confirmed (Low) | `observe-views.ts:3428`, `pests.ts:593` |
| PB-5 | Confirmed (Low) | `field-work-advisory.ts:97-113`, `pests.ts:544-546` |
| NEW-01 | New (Low) | Night blight write replaces `cropQuality` |

Counts: confirmed 5, corrected 0, invalidated 0, new 1 (superseded 0,
needs-runtime 0). Runtime was not re-probed.

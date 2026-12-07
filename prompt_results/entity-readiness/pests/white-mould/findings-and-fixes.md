# White mould (`white_mould`) — findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon. Runtime: **not re-probed**. Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead, materially misleading, economically exploitable, major compliance gap; Medium = partial mechanic, hidden state, material agent friction; Low = localized schema/doc/helper drift.

---

## WM-1 — No crop-bound fungicide window for soybean white mould

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1250` (`CROP_SPRAY_WINDOWS`); consumer `src/farmbench/engine/observe-alerts.ts:1292`.
- **Why it matters:** `CROP_SPRAY_WINDOWS` only defines `dry_bean`, `barley`, `potato`. `cropSprayWindowFor('soybean')` returns `undefined`, so `cropSprayWindowAlert` returns `null` for white mould. The comment at `observe-alerts.ts:1279` ("missed head/blight/white-mould window is visible") is therefore false for white mould, and the agent never gets a deadline-based "spray before day X" opportunity the way other diseases do.
- **Exact fix:** add a `soybean` rule to `CROP_SPRAY_WINDOWS` with `profileId:'white_mould'`, a flowering-relative window (e.g. `startsBeforeFloweringDays:7`, `endsAfterFloweringDays:14`), `enablingTool:'spray_field'`, and `actionPressure` from `PEST_PROFILES['white_mould'].actionThreshold`. Optionally add a `whiteMouldTimingGrade` analogue of `sclerotiniaTimingGrade` in `crop-quality.ts` and consume it in the soybean harvest branch.
- **Regression scenario (positive):** soybean at `flowering`, `predictedFloweringDay` set, `infectionPressure ≥ actionThreshold` → `cropSprayWindowAlert` returns a non-null alert naming `spray_field` and a `deadlineDay`.
- **Regression scenario (negative):** same field outside the window, or `infectionPressure < actionThreshold` → returns `null`.

---

## WM-2 — Scouting records generic seeded pressure, not persisted infection pressure

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work.ts:730` (`pestPressureComponents` without profile/infection pressure), recorded at `field-work.ts:903-910`; contrast advisory `src/farmbench/tools/registry/field-work-advisory.ts:164` which *does* prefer `stand.infectionPressure`.
- **Why it matters:** the harvest-settling pressure is `stand.infectionPressure` (wetness/degree-day driven, `crop-zones.ts:1648`), but `scout_field` records the max of a fresh single-day `advancePestPressure` baseline. `pestObservationAlerts` and the spray scouting gate read the recorded value, so the agent can be warned (or not) on a number that differs from what actually settles the loss. Hidden-state mismatch = material agent friction.
- **Exact fix:** in `scout_field`, when `stand.infectionPressure` is present, use it for the `disease` component of `scopedComponents` (mirroring `pestEpidemiologyAdvice`), before noise and recording. Keep the generic pressure for crops without a persisted infection value.
- **Regression scenario (positive):** a wet soybean stand with `stand.infectionPressure = 0.6` records a disease pressure near 0.6 in `scoutingHistory` and raises the threshold alert.
- **Regression scenario (negative):** a dry stand with `infectionPressure = 0` does not record a spurious high disease pressure.

---

## WM-3 — Harvest-stage gate drops `white_mould`, defaulting max loss to 0.25

- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic), downstream value not re-probed
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1013-1027` and `:1235-1253`; stage gate `src/farmbench/engine/pests.ts:547-553`; default `src/farmbench/engine/yield.ts:455`.
- **Why it matters:** `white_mould.susceptibleStages = ['flowering','grain_fill']`. At harvest the stand stage is usually `mature`, so `profileForCropState` returns no disease profile unless `field.cropQuality.settledPestProfileId` was stamped on the last Night. `diseaseSeverityYieldFactor(diseasePressure, undefined)` then uses the default `0.25` instead of the published `0.22`. The band applied at settlement is not the published one.
- **Exact fix:** treat a profile that was settled during the season as harvest-relevant (e.g. pass `persistedProfileId` from the season's peak or allow `mature` for a profile with `susceptibleStages` that included the settled stage), or make the harvest branch fall back to `PEST_PROFILES['white_mould'].maxYieldLossPct` for soybean. Alternatively pass an explicit `maxYieldLossPct` rather than relying on the function default.
- **Regression scenario (positive):** mature soybean harvested after a white-mould season applies `0.22` (profile), visible in `harvestReport`.
- **Regression scenario (negative):** a soybean crop with no white-mould history applies no disease loss (factor 1).

---

## WM-4 — `pestEconomics` is reported but its value factor is intentionally not applied for disease

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1245-1253` (`pestValueFactor = 1` when `kind==='disease'`), `:1280-1289` (`pestEconomics` computed), `:1468` (stored in `harvestReport`).
- **Why it matters:** the report publishes `preventableLossCentsPerAcre`/`netBenefitCentsPerAcre` for white mould while the applied loss comes from `diseaseFactor`. An agent or evaluator reading `pestEconomics` can mistake it for the settled amount; the two are different computations.
- **Exact fix:** either drop `pestEconomics` for disease profiles, or label it `advisory:true`/`applied:false` in the report so it cannot be read as settled.
- **Regression scenario (positive):** the report for a disease harvest carries an explicit `applied:false` marker.
- **Regression scenario (negative):** a non-disease profile still reports an applied economics block.

---

## WM-5 — `pestDailyGrowth` has no caller

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:1062`.
- **Why it matters:** `precision-agronomy.md:51` describes it as "advisory"; in current source it has zero callers (not even the advisory module). A helper with no caller is not an implemented loop and the doc overstates its status.
- **Exact fix:** remove `pestDailyGrowth`, or wire it into `pestEpidemiologyAdvice`, and update `lat.md/precision-agronomy.md` to match.
- **Regression scenario (positive):** if kept, a test asserts the advisory path calls it.
- **Regression scenario (negative):** no production import remains after removal.

---

## WM-6 — Profile treatment cost is advisory, not the ledger charge

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:402` (2,800¢/acre), advisory use only; actual spray charge via `createSprayWorkOrder` (`registry-work-orders.ts:1790`).
- **Why it matters:** the prompt's "charges 2,800¢/acre from state" is not literally implemented; the agent pays the product price × rate. This is defensible modelling but the profile cost and the real cost can diverge, so economic-threshold advice can be miscalibrated relative to actual spend.
- **Exact fix:** document that `treatmentCostCentsPerAcre` is advisory, or derive the threshold from the actual catalog product cost when a catalog is available.
- **Regression scenario (positive):** with a catalog, the economic threshold reflects the real product cost.
- **Regression scenario (negative):** without a catalog the profile estimate is used and labelled advisory.

---

## WM-7 — Live pest-alert call site cannot use the crop-specific value

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:3428` (`pestObservationAlerts(state)`); fallback `src/farmbench/engine/pests.ts:593`, `:682-683`.
- **Why it matters:** the "V-04 resolved" claim (alert crop value from `pestCropValueCentsPerAcre`) only holds when a catalog is passed. The real observation call passes none, so `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` is always used, making the white-mould economic threshold in live alerts a constant-based number rather than the soybean crop value.
- **Exact fix:** thread the crop catalog through `ObservationOptions`/`buildObservationContext` and pass it at `observe-views.ts:3428`.
- **Regression scenario (positive):** a live observation alert for soybean uses the soybean yield-ceiling × base-price value.
- **Regression scenario (negative):** absent catalog, the constant fallback is used and marked as such in alert `data`.

# Findings and fixes — `corn_rootworm` (Corn rootworm)

Full rewrite against current source (HEAD `b170effb`, `agronomy.ts` mtime 2026-11-28 18:50). Open findings re-verified by direct read; resolved items at the end. Every finding has an exact file/symbol fix and positive/negative regressions.

Persona: seed 1001, ruleset `standard`, canonical opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/`; **committed-artifact** = dated doc claim; **runtime-probed = none**.

## V-01 — High — Prompt/design 'advisory-only' premise is stale for several helpers
**source-verified.** Current source gives production callers to helpers the prompt treats as advisory-only: `pestLossBand` → `pestSettlementEconomics` (`pests.ts:428-442`) → `crop-completion-harvest.ts:1075`; `pestTreatmentDecision` → `pestObservationAlerts` (`pests.ts:389`) → `observe-views.ts:2693`; `projectResistanceTrajectory` → `agronomy.ts:332-338`; `economicThresholdPressure` → `wildlife.ts:318`. Only `pestDegreeDayPressure` and `pestDailyGrowth` remain caller-free (V-03). An audit calling all five dead would be wrong. **committed-artifact:** `CHANGELOG.md` corroborates profile-authoritative settlement/alerts.
**Fix:** Update design note and audit prompts to name the live callers; no engine change for the wiring itself.
**Positive:** Harvest a pressured host and assert `lot.pestEconomics.profileId` is state-derived. **Negative:** Assert no shipped code path labels `pestLossBand`/`pestTreatmentDecision` advisory-only.

## V-02 — High — 2,600¢/acre profile treatment cost is not the spray cash charge
**source-verified.** `PEST_PROFILES.corn_rootworm.treatmentCostCentsPerAcre = 2600` (`pests.ts:108`) is consumed only inside `pests.ts` by `pestTreatmentDecision:603`, `pestLossBand:778`, `pestSettlementEconomics:423-442` and `wildlife.ts:324`. A source-wide search finds no spray handler reading it; actual spray cash comes from product/rate through `spray_field` (`tools/registry/field-work.ts:181`). The advertised entity cost is advisory-only.
**Fix:** Feed `treatmentCostCentsPerAcre` into the spray settlement charge, or document it explicitly as an advisory estimate rather than a posted cost.
**Positive:** A treatment order posts exactly the profile-derived cost for an acre. **Negative:** A caller-supplied efficacy/cost cannot alter the posted charge; state rejects or overrides it.

## V-03 — Medium — Degree-day band is advisory-only in the live settlement path
**source-verified.** `pestDegreeDaysForDay` has one advisory caller (`field-work-advisory.ts:145`); `pestDegreeDayPressure` and `pestDailyGrowth` have no callers; `degreeDayThreshold` has no consumer outside the advisory helpers in `pests.ts`. The live `fieldPestQuality` (`agronomy.ts:557-633`) uses `advancePestPressure` with seeded fixed growth and never reads the profile band (though it is now guild/stage-aware at `:536-553`).
**Fix:** Use `profile.degreeDayThreshold` in `pestPressureComponents` (`agronomy.ts:493-554`) or label the band advisory-only in the scout tool description.
**Positive:** A pressured host below the DD band shows no yield penalty. **Negative:** A field above the band shows a persisted penalty derived from the profile band.

## V-04 — Medium — Fixed alert crop value misprices the economic threshold
**source-verified.** `pestObservationAlerts` uses `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100,000` (`pests.ts:343`, `:392`), not a catalog-derived host value; `crop-completion-harvest.ts:1078` reuses the same constant for `pestSettlementEconomics`, so both the alert threshold and booked economics use the proxy.
**Fix:** Replace the constant in `pestObservationAlerts` (`pests.ts:389-393`) and `crop-completion-harvest.ts:1078` with the catalog crop value used by settlement.
**Positive:** Alert threshold equals the settlement threshold for the same field. **Negative:** Alert never recommends treatment below the state-derived economic threshold.

## V-05 — High — 25% maximum loss does not reach the lot grade for corn rootworm
**source-verified.** `fieldPestQuality` uses a fixed 0.55 (or 0.30 under outbreak) floor (`agronomy.ts:596-633`) and never reads `profile.maxYieldLossPct`; the corn/corn_early insect path in `crop-completion-harvest.ts:922-941` applies `diseaseSeverityYieldFactor` only to a `kind === 'disease'` profile, so it does not settle the insect profile's band. `pestSettlementEconomics` books the 25% loss into `lot.pestEconomics` (`pests.ts:423-442`; `crop-completion-harvest.ts:1072-1079`) but that record does not multiply `settledValueFactor` (`:1037-1048`).
**Fix:** Apply `PEST_PROFILES.corn_rootworm.maxYieldLossPct` to `settledValueFactor` for host lots (`crop-completion-harvest.ts:1037-1048`) or derive the `fieldPestQuality` floor from the selected profile.
**Positive:** An untreated outbreak lowers the host lot value/grade versus a treated control. **Negative:** A treated lot inside the label window keeps the efficacy-protected value; no caller label can forge it.

## Resolved (do not re-report as open)

- **Profile-authoritative settlement/alerts are live:** `pestLossBand` → `pestSettlementEconomics` (`pests.ts:423-442`, `crop-completion-harvest.ts:1075`), `pestTreatmentDecision` → `pestObservationAlerts` (`pests.ts:389`, `observe-views.ts:2693`), `projectResistanceTrajectory` → `agronomy.ts:332-338`, `economicThresholdPressure` → `wildlife.ts:318` — **source-verified** + **committed-artifact**.
- **Live pressure now profile-aware** for guild and `susceptibleStages` (`agronomy.ts:536-553`) — **source-verified** recent hardening; the degree-day band remains advisory (V-03).
- **`profileForCropState`** (`pests.ts:264-311`) is the single first-match authority, excludes provisional profiles, honours stages — **source-verified**.
- **Beneficial suppression** (`cropRelevantBeneficialSuppression`, `agronomy.ts:451`, `field-work.ts:1380`) and **wildlife damage** (`wildlifeFieldFactor`, `agronomy.ts:1153`) live — **source-verified**.

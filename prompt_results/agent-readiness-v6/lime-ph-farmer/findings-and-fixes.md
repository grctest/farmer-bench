# Findings and fixes — Lime-and-pH farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every open finding carries an exact file/symbol fix plus a positive and negative regression scenario.

Status re-derived from current source on 2026-11-29. RESOLVED items no longer reproduce and are not carried forward. Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Open findings

| ID | Sev | Stage(s) | Current-source finding | Source path / symbol | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| LP-02 | Medium | 3,4 | variableRateApply returns UNSUPPORTED_PRODUCT for lime with redirect apply_lime, while limeRecommendationsByZone and read tools produce per-zone t/ac prescriptions that cannot settle as one VRA plan. | tools/registry/observability-variable-rate.ts#variableRateApply (:110-119); engine/soil-variable-rate.ts#limeRecommendationsByZone (:173); tools/registry/w3-read-tools.ts | Implement a lime branch in variableRateApply creating one apply_lime work order per approved zone with inventory debit, or have limeRecommendationsByZone emit an advisory marker and enablingTool apply_lime. | A precision-grid lime prescription creates zoned apply_lime orders and each soil pH changes once. | A non-lime VRA product continues through the existing path. |
| LP-03 | Medium | 2,3,4 | recommend_lime requires a finite positive targetPh and optional bufferPh but still returns a recommendation from field pH when no completed soil test exists; apply_lime delegates to createLimeWorkOrder with no soil-test precondition, accepting caller rate aliases. | tools/registry/w3-read-tools.ts#recommend_lime (:265-335, fieldFallback and soilTestResultAvailable filter); tools/registry/field-work.ts#apply_lime (:405); tools/registry-work-order-lime.ts#createLimeWorkOrder | Require soilTestResultAvailable for the field in recommend_lime/apply_lime handlers and echo ignoredArgs for caller rates above a published ceiling. | A recommendation without a completed soil test returns PRECONDITION_FAILED naming soil_test. | A completed test yields a range-bounded rate and a normal application. |
| LP-04 | Low | 4 | applyVariableRateToField is referenced only inside soil-variable-rate.ts#applyVariableRatePrescription; no public tool settles a lime or VRA prescription through it. | engine/soil-variable-rate.ts#applyVariableRateToField (:627) and #applyVariableRatePrescription (:665) | Wire applyVariableRateToField into the VRA apply tool for non-lime products, or document it as an internal helper in lat.md/precision-agronomy.md. | An approved non-lime VRA prescription mutates zone soil through a public tool. | A lime prescription remains redirected to apply_lime. |

## Now resolved since the prior v6 audit (source-verified, not open)

| ID | Prior sev | Current-source observation | Evidence class |
|---|---|---|---|
| LP-01 | High | soil-grading.ts adds LIME_AUDIT_HORIZON_DAYS=365 and LIME_STALE_DAYS_WITHIN_HORIZON=274 and limeStaleStatus defaults to that window, with PAYBACK_BEYOND_HORIZON disclosure for the three-season rule. | source-verified |

Continuity: each resolved item was re-read this session and removed from the open set rather than silently dropped.

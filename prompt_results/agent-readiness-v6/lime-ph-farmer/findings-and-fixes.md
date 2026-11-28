# Findings and fixes — Lime-and-pH farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## LP-02 — [Medium] [OPEN] variable_rate_apply rejects lime while recommendations emit per-zone lime

**Current status (source-verified):** Tools/registry/observability-variable-rate.ts:110-119 returns UNSUPPORTED_PRODUCT for lime with redirect apply_lime, while soil-variable-rate.ts#limeRecommendationsByZone (:173) and w3-read-tools.ts produce per-zone t/ac prescriptions that cannot settle as one VRA plan. source-verified.

**Fix (exact file/symbol):** Either implement a lime branch in observability-variable-rate.ts#variableRateApply creating one apply_lime work order per approved zone with inventory debit, or have limeRecommendationsByZone emit an advisory marker and enablingTool apply_lime.

- **Positive regression:** A precision-grid lime prescription creates zoned apply_lime orders and each soil pH changes once.
- **Negative regression:** A non-lime VRA product continues through the existing path.

## LP-03 — [Medium] [OPEN] Caller-authored target/buffer pH and rates are not bound to a completed soil test

**Current status (source-verified):** recommend_lime requires targetPh and optionally bufferPh but no source path binds them to a completed soil-test result before producing tons/ac; apply_lime accepts rate aliases directly (tools/registry/field-work.ts apply_lime case). source-verified.

**Fix (exact file/symbol):** In tools/registry/field-work.ts recommend_lime/apply_lime handlers require engine/soil-test.ts#soilTestResultAvailable for the field and echo ignoredArgs for caller rates above a published ceiling.

- **Positive regression:** A recommendation without a completed soil test returns PRECONDITION_FAILED naming soil_test.
- **Negative regression:** A completed test yields a range-bounded rate and a normal application.

## LP-04 — [Low] [OPEN] applyVariableRateToField has no live public caller

**Current status (source-verified):** engine/soil-variable-rate.ts#applyVariableRateToField (:627) is referenced only inside soil-variable-rate.ts (:665, within applyVariableRatePrescription); no public tool settles a lime or VRA prescription through it. source-verified.

**Fix (exact file/symbol):** Wire engine/soil-variable-rate.ts#applyVariableRateToField into the VRA apply tool for non-lime products, or document it as an internal helper in lat.md/precision-agronomy.md.

- **Positive regression:** An approved non-lime VRA prescription mutates zone soil through a public tool.
- **Negative regression:** A lime prescription remains redirected to apply_lime.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.

### LP-01 — [High] [RESOLVED] Lime staleness cycle is now reachable inside the 365-day horizon

**Evidence:** Historical finding claimed LIME_STALE_SEASONS=3 / LIME_STALE_DAYS=1095 made the defining reapplication cycle unreachable. Current engine/soil-grading.ts adds LIME_AUDIT_HORIZON_DAYS=365 and LIME_STALE_DAYS_WITHIN_HORIZON=274 (:303-314) and limeStaleStatus defaults staleAfterDays to that within-horizon window (:358), with an explicit PAYBACK_BEYOND_HORIZON disclosure when the three-season rule is requested (:366-368). source-verified.

**Resolution:** No code fix needed; preserve an explicit while-horizon test for limeStalenessYieldFactor degradation.

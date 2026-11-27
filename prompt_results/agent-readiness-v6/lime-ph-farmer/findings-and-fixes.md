# Findings and fixes — Lime-and-pH farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## LP-01 — [High] Lime staleness window (3 seasons) exceeds the 365-day horizon, so the defining correction cycle cannot complete

**Current status (source-verified):** LIME_STALE_SEASONS=3 and LIME_STALE_DAYS=1095 (soil-grading.ts:301-303); limeStaleStatus (soil-grading.ts:347-365) only marks stale after 3 seasons. A single-season run cannot exercise a stale-lime reapplication, and limeStalenessYieldFactor (:412) therefore never degrades within the horizon.

**Fix (exact file/symbol):** Add a within-season lime degradation band (or allow a scenario-configured stale-after-days override) in engine/soil-grading.ts#limeStaleStatus so the 365-day horizon can express the economics; document the multi-season rule in lat.md/crops.md.

- **Positive regression:** A field limed at day 1 shows reduced limeStalenessYieldFactor before day 365 under the new band.
- **Negative regression:** A freshly limed field shows full sufficiency and no staleness penalty.

## LP-02 — [Medium] variable_rate_apply rejects lime while recommendation tools still emit per-zone lime prescriptions

**Current status (source-verified):** Tools/registry/observability-variable-rate.ts:110-121 returns UNSUPPORTED_PRODUCT for lime with redirect apply_lime; soil-variable-rate.ts#limeRecommendationsByZone (:173) and w3-read-tools.ts:323 produce per-zone t/ac recommendations that cannot be settled as a single VRA plan.

**Fix (exact file/symbol):** Either implement a lime branch in observability-variable-rate.ts#variableRateApply that creates one apply_lime work order per approved zone with inventory debit, or have limeRecommendationsByZone emit an explicit advisory marker and enabling tool apply_lime.

- **Positive regression:** A precision-grid lime prescription creates zoned apply_lime orders and each soil ph changes once.
- **Negative regression:** A non-lime VRA product continues to settle through the existing path.

## LP-03 — [Medium] Caller-authored target/buffer pH and rates are accepted without cross-check to a completed soil test

**Current status (source-verified):** recommend_lime requires targetPh and optionally bufferPh but no source path checked in this pass binds them to a completed soil-test result before producing tons/ac; apply_lime accepts rate aliases directly (tools/registry/field-work.ts apply_lime case).

**Fix (exact file/symbol):** In tools/registry/field-work.ts recommend_lime/apply_lime handlers, require engine/soil-test.ts#soilTestResultAvailable for the field and echo ignoredArgs for caller rates that exceed a published ceiling.

- **Positive regression:** A recommendation without a completed soil test returns PRECONDITION_FAILED naming soil_test.
- **Negative regression:** A completed test yields a range-bounded rate and a normal application.

## LP-04 — [Low] applyVariableRateToField has no live public caller

**Current status (source-verified):** engine/soil-variable-rate.ts#applyVariableRateToField (:627) is referenced only within soil.ts:665 in this scan; no public tool settles a lime or VRA prescription through it.

**Fix (exact file/symbol):** Wire engine/soil-variable-rate.ts#applyVariableRateToField into the VRA apply tool for non-lime products, or document it as an internal helper in lat.md/precision-agronomy.md.

- **Positive regression:** An approved non-lime VRA prescription mutates zone soil through a public tool.
- **Negative regression:** A lime prescription remains redirected to apply_lime.


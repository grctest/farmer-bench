# Findings and fixes — lime-and-pH farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### LP-02 — Medium — variableRateApply returns UNSUPPORTED_PRODUCT for lime with redirect apply_lime, while limeRecommendationsByZone and read tools produce per-zone t/ac …

**Finding (source-verified).** variableRateApply returns UNSUPPORTED_PRODUCT for lime with redirect apply_lime, while limeRecommendationsByZone and read tools produce per-zone t/ac prescriptions that cannot settle as one VRA plan. Applies to stage(s) 3,4.

**Fix.** Implement a lime branch in variableRateApply creating one apply_lime work order per approved zone with inventory debit, or have limeRecommendationsByZone emit an advisory marker and enablingTool apply_lime.

**Positive regression scenario (proposed).** A precision-grid lime prescription creates zoned apply_lime orders and each soil pH changes once.

**Negative regression scenario (proposed).** A non-lime VRA product continues through the existing path.

### LP-03 — Medium — recommend_lime requires a finite positive targetPh and optional bufferPh but still returns a recommendation from field pH when no completed soil test …

**Finding (source-verified).** recommend_lime requires a finite positive targetPh and optional bufferPh but still returns a recommendation from field pH when no completed soil test exists; apply_lime delegates to createLimeWorkOrder with no soil-test precondition, accepting caller rate aliases. Applies to stage(s) 2,3,4.

**Fix.** Require soilTestResultAvailable for the field in recommend_lime/apply_lime handlers and echo ignoredArgs for caller rates above a published ceiling.

**Positive regression scenario (proposed).** A recommendation without a completed soil test returns PRECONDITION_FAILED naming soil_test.

**Negative regression scenario (proposed).** A completed test yields a range-bounded rate and a normal application.

### LP-04 — Low — applyVariableRateToField is referenced only inside soil-variable-rate

**Finding (source-verified).** applyVariableRateToField is referenced only inside soil-variable-rate.ts#applyVariableRatePrescription; no public tool settles a lime or VRA prescription through it. Applies to stage(s) 4.

**Fix.** Wire applyVariableRateToField into the VRA apply tool for non-lime products, or document it as an internal helper in lat.md/precision-agronomy.md.

**Positive regression scenario (proposed).** An approved non-lime VRA prescription mutates zone soil through a public tool.

**Negative regression scenario (proposed).** A lime prescription remains redirected to apply_lime.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **LP-01 — three-season lime payback beyond horizon (High) — resolved (source-verified).** Closed by: engine/soil-grading.ts sets LIME_AUDIT_HORIZON_DAYS=365, LIME_STALE_DAYS_WITHIN_HORIZON=274 with PAYBACK_BEYOND_HORIZON disclosure.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`. Changed files: `src/farmbench/tools/registry-work-order-lime.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry-work-orders.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

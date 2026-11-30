# Findings and fixes — intercrop-grazing farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### C-60-1 — Critical — terminate_intercrop refuses to run unless an active/reserved terminate_cover order with a machine is bound, but createTerminateWorkOrder returns …

**Finding (source-verified).** terminate_intercrop refuses to run unless an active/reserved terminate_cover order with a machine is bound, but createTerminateWorkOrder returns NO_CROP for a companion-only field and NOT_A_COVER for a cash-crop field (only cover_mix/alfalfa qualify); the direct termination path, N credit and residue payoff are unreachable. Applies to stage(s) 4,6,7.

**Fix.** Remove the work-order precondition from terminate_intercrop and keep it a direct mutation, or create a companion-aware cover-termination work order from field.intercrop binding state-derived machine/operator and deduplicating N credit.

**Positive regression scenario (proposed).** An aged clover companion on a bare field terminates once, banking N and residue with no prior work order.

**Negative regression scenario (proposed).** A field without a companion is still refused; a second termination returns PRECONDITION_FAILED; no double N credit.

### M-60-2 — Medium — coverPaddockFor calls restPaddockGrowth with rainMm:0 and nitrogenKgHa:0, so 21-day regrowth ignores live weather and soil N although both are …

**Finding (source-verified).** coverPaddockFor calls restPaddockGrowth with rainMm:0 and nitrogenKgHa:0, so 21-day regrowth ignores live weather and soil N although both are available in the module. Applies to stage(s) 3.

**Fix.** Derive rain from elapsed rest days and N from field.soil.nitrogenKgHa and pass both to restPaddockGrowth with a documented neutral fallback.

**Positive regression scenario (proposed).** A rainy rest yields more standing forage than a dry rest for the same field/herd.

**Negative regression scenario (proposed).** Zero-rain neutral-soil runs stay bit-identical.

### L-60-1r — Low — Residual of resolved M-60-1: get_intercrop_status publishes alerts: intercropAlerts(state)

**Finding (source-verified).** Residual of resolved M-60-1: get_intercrop_status publishes alerts: intercropAlerts(state).length only, and intercropAlerts emits a still-standing message with no enabling tool; the observation layer now supplies the cover_ready alert with requires terminate_intercrop, so the core disclosure gap is closed. Applies to stage(s) 1.

**Fix.** Publish full alert objects with enablingTool from get_intercrop_status and add graze_cover_crop/plant_intercrop hints to intercropAlerts.

**Positive regression scenario (proposed).** get_intercrop_status names terminate_intercrop for an eligible companion.

**Negative regression scenario (proposed).** Fields with no companion stay silent; no mutation logic changes.

### L-60-3 — Low — manureHandlingEconomics is a published helper for manure equipment/labour/haul cost with no production caller; grazing banks manure N and feed value …

**Finding (source-verified).** manureHandlingEconomics is a published helper for manure equipment/labour/haul cost with no production caller; grazing banks manure N and feed value but no handling charge settles. Applies to stage(s) 5.

**Fix.** Wire the helper into grazing settlement (or an explicit spread action) or document it advisory-only and remove settlement implications.

**Positive regression scenario (proposed).** A grazing bout returning manure posts a bounded handling charge.

**Negative regression scenario (proposed).** Runs without companion grazing remain unchanged.

### L-60-4 — Low — terminateIntercrop banks profile

**Finding (source-verified).** terminateIntercrop banks profile.nitrogenCreditKgHa directly while the standard cover path uses coverCropNitrogenCredit and rye advice applies cerealRyeImmobilizationPenaltyLbAc; the companion rye credit does not match published immobilization advice. Applies to stage(s) 4,6.

**Fix.** Apply the rye penalty on companion rye termination or route both paths through one cover-credit helper and document stacking.

**Positive regression scenario (proposed).** Companion rye termination reports the same net credit as standard rye advice.

**Negative regression scenario (proposed).** Clover/vetch credits unchanged and no double credit appears.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-60-1 — cover-ready enabling tool — resolved (source-verified).** Closed by: engine/observe-alerts.ts#fieldDecisionProjection emits field:*:cover_ready with requires terminate_intercrop (:1408/:1412) and #salesAlertEnablingTool maps that id (:2346); intercropAlerts published via observe-views.ts.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/tools/registry/intercropping.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

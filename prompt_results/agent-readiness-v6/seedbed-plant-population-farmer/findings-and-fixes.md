# Findings and fixes — seedbed and plant-population farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### SP-01 — Medium — plantingSeedbedFactor consumes population but the stand persists only populationFactor and emergedPlantsPerAcre; no persisted targetPopulationPerAcre …

**Finding (source-verified).** plantingSeedbedFactor consumes population but the stand persists only populationFactor and emergedPlantsPerAcre; no persisted targetPopulationPerAcre is surfaced by get_field_status, and get_replant_advice derives independently. Applies to stage(s) 2,6.

**Fix.** Persist targetPopulationPerAcre alongside populationFactor on the CropStand in applyCropWorkOrderCompletion and surface both in get_field_status.

**Positive regression scenario (proposed).** A planted stand reports target vs emerged population and a thin-stand flag after emergence.

**Negative regression scenario (proposed).** A stand planted without a target retains no target field and emits no comparison.

### SP-02 — Medium — plant_field admits seedPlateId/meterSetting/tenderCleanoutVerified but the only handling is plate_mismatch/meter_mismatch/tender warnings in the …

**Finding (source-verified).** plant_field admits seedPlateId/meterSetting/tenderCleanoutVerified but the only handling is plate_mismatch/meter_mismatch/tender warnings in the planting spec; no path refuses a mismatched plate/meter or unverified cleanout. Applies to stage(s) 3.

**Fix.** Validate seedPlateId/meterSetting against the crop seed rate and require tenderCleanoutVerified for a different prior crop, returning a specific code rather than a warning.

**Positive regression scenario (proposed).** A mismatched meter is refused with METER_MISMATCH before seed is charged.

**Negative regression scenario (proposed).** A compatible plate/meter with verified cleanout books normally.

### SP-04 — Low — createCropStand is called from crop-completion

**Finding (source-verified).** createCropStand is called from crop-completion.ts and crop-zones.ts; no explicit invariant asserts zone stands inherit population/downforce/depth effect fields from the parent work order. Applies to stage(s) 4.

**Fix.** Add an invariant in engine/state/invariants-extra.ts asserting zone stands inherit population/downforce/depth effect fields from the parent work order.

**Positive regression scenario (proposed).** A zoned planting produces stands whose establishment factors match the parent order.

**Negative regression scenario (proposed).** A single-field planting is unaffected.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **SP-03 — crustingStandFactor texture — resolved (source-verified).** Closed by: engine/crop-completion.ts#crustingEmergenceLossFraction live callers pass actual texture; engine/phenology.ts#crustingStandFactor explicitly deprecated.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`. Changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/tools/registry-work-order-planting.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

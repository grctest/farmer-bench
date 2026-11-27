# Findings and fixes — Seedbed and plant-population farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## SP-01 — [Medium] targetPopulation is advisory and capped without a binding emergence target on the completed stand

**Current status (source-verified):** plantingSeedbedFactor consumes population (crop-interventions.ts:50-80) but the stand stores establishment factors, not a persisted target population that observation can compare against emerged plants; get_replant_advice derives from field stand state independently (observability.ts:2454-2456).

**Fix (exact file/symbol):** In engine/crop-completion.ts#applyCropWorkOrderCompletion, persist targetPopulationPerAcre and populationFactor on the CropStand and surface both in get_field_status so the agent can verify achievement.

- **Positive regression:** A planted stand reports target vs emerged population and a thin-stand flag after emergence.
- **Negative regression:** A stand planted without a target retains no target field and emits no comparison.

## SP-02 — [Medium] Plate/meter mismatch and cleanout claims are warnings, not enforced gates

**Current status (source-verified):** plant_field admits seedPlateId/meterSetting/tenderCleanoutVerified (tools/registry/field-work.ts:117 and planting effect fields) but no source path refuses a mismatched plate/meter or unverified cleanout; the prompt explicitly asks that mismatches be traced beyond warnings.

**Fix (exact file/symbol):** In tools/registry-work-order-planting.ts#createPlantingWorkOrder, validate seedPlateId/meterSetting against the crop seed rate and require tenderCleanoutVerified for a lot with a prior different crop, returning a specific code rather than only a warning.

- **Positive regression:** A mismatched meter is refused with METER_MISMATCH before seed is charged.
- **Negative regression:** A compatible plate/meter with verified cleanout books normally.

## SP-03 — [Low] timing-curves retains a legacy wrapper that hardcodes loam

**Current status (source-verified):** timing-curves.ts:224-238 comments that new work must call crustingEmergenceLossFraction directly and shows a wrapper returning 1 - crustingEmergenceLossFraction(rainMmSincePlanting, "loam"). Live callers in crop-zones.ts pass actual texture (:1445), so the wrapper appears advisory.

**Fix (exact file/symbol):** Remove or explicitly mark the legacy loam wrapper in engine/timing-curves.ts as deprecated in lat.md so no agent uses it as a crop-specific authority.

- **Positive regression:** A field with clay texture uses clay crusting loss in crop-zones.ts.
- **Negative regression:** A caller of the legacy wrapper receives a clear advisory-only marker.

## SP-04 — [Low] Work-order fanout must preserve plant-effect fields across zones

**Current status (source-verified):** createCropStand is called in crop-completion.ts:1012 and crop-zones.ts:497; the prompt asks that plant-effect fields survive zone fanout. No invariant explicitly asserts effectData parity between full-field and zone paths was found in this pass.

**Fix (exact file/symbol):** Add an invariant in engine/state/invariants-extra.ts asserting that zone stands inherit population/downforce/depth effect fields from the parent work order.

- **Positive regression:** A zoned planting produces stands whose establishment factors match the parent order.
- **Negative regression:** A single-field planting is unaffected.


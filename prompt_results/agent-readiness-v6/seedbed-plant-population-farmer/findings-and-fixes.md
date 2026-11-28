# Findings and fixes — Seedbed and plant-population farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## SP-01 — [Medium] [OPEN] Target population is advisory and not observable as an achieved value

**Current status (source-verified):** plantingSeedbedFactor consumes population (engine/crop-interventions.ts:50-80) but the stand persists populationFactor (engine/phenology.ts:164; crop-completion.ts:952) and derived emerged plants/acre (:183) with no persisted targetPopulationPerAcre that get_field_status can compare against; get_replant_advice derives independently. source-verified.

**Fix (exact file/symbol):** In engine/crop-completion.ts#applyCropWorkOrderCompletion persist targetPopulationPerAcre and populationFactor on the CropStand and surface both in get_field_status.

- **Positive regression:** A planted stand reports target vs emerged population and a thin-stand flag after emergence.
- **Negative regression:** A stand planted without a target retains no target field and emits no comparison.

## SP-02 — [Medium] [OPEN] Plate/meter mismatch and cleanout claims are warnings, not enforced gates

**Current status (source-verified):** plant_field admits seedPlateId/meterSetting/tenderCleanoutVerified (tools/registry/field-work.ts; registry-work-order-planting.ts:204-222) but the only handling is plate_mismatch warnings (registry-work-order-planting.ts:282-288); no path refuses a mismatched plate/meter or unverified cleanout. source-verified.

**Fix (exact file/symbol):** In tools/registry-work-order-planting.ts#createPlantingWorkOrder validate seedPlateId/meterSetting against the crop seed rate and require tenderCleanoutVerified for a lot with a prior different crop, returning a specific code rather than a warning only.

- **Positive regression:** A mismatched meter is refused with METER_MISMATCH before seed is charged.
- **Negative regression:** A compatible plate/meter with verified cleanout books normally.

## SP-04 — [Low] [OPEN] No invariant asserts plant-effect parity across zone fanout

**Current status (source-verified):** createCropStand is called in crop-completion.ts:1012 and crop-zones.ts:497; no explicit invariant was found asserting that zone stands inherit population/downforce/depth effect fields from the parent work order. source-verified.

**Fix (exact file/symbol):** Add an invariant in engine/state/invariants-extra.ts asserting zone stands inherit population/downforce/depth effect fields from the parent work order.

- **Positive regression:** A zoned planting produces stands whose establishment factors match the parent order.
- **Negative regression:** A single-field planting is unaffected.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.

### SP-03 — [Low] [RESOLVED] Legacy loam crusting wrapper is now annotated deprecated

**Evidence:** Historical finding flagged a hardcoded-loam wrapper. Current engine/timing-curves.ts:224-238 still defines crustingStandFactor with 'loam' but explicitly marks it deprecated and directs new work to crustingEmergenceLossFraction; live callers in crop-zones.ts pass actual texture. source-verified.

**Resolution:** No code fix needed; the code now carries the advisory marker. Keep the @lat/lat.md doc marker aligned.

# Findings and fixes — Seedbed and plant-population farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every open finding carries an exact file/symbol fix plus a positive and negative regression scenario.

Status re-derived from current source on 2026-11-29. RESOLVED items no longer reproduce and are not carried forward. Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Open findings

| ID | Sev | Stage(s) | Current-source finding | Source path / symbol | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| SP-01 | Medium | 2,6 | plantingSeedbedFactor consumes population but the stand persists only populationFactor and emergedPlantsPerAcre; no persisted targetPopulationPerAcre is surfaced by get_field_status, and get_replant_advice derives independently. | engine/crop-interventions.ts#plantingSeedbedFactor (:50-80); engine/phenology.ts#createCropStand (:164/:183); engine/crop-completion.ts#applyCropWorkOrderCompletion (:952) | Persist targetPopulationPerAcre alongside populationFactor on the CropStand in applyCropWorkOrderCompletion and surface both in get_field_status. | A planted stand reports target vs emerged population and a thin-stand flag after emergence. | A stand planted without a target retains no target field and emits no comparison. |
| SP-02 | Medium | 3 | plant_field admits seedPlateId/meterSetting/tenderCleanoutVerified but the only handling is plate_mismatch/meter_mismatch/tender warnings in the planting spec; no path refuses a mismatched plate/meter or unverified cleanout. | tools/registry-work-order-planting.ts (:939-963 arguments; :275-292 warnings only) and tools/registry/field-work.ts#fieldWorkToolEntries | Validate seedPlateId/meterSetting against the crop seed rate and require tenderCleanoutVerified for a different prior crop, returning a specific code rather than a warning. | A mismatched meter is refused with METER_MISMATCH before seed is charged. | A compatible plate/meter with verified cleanout books normally. |
| SP-04 | Low | 4 | createCropStand is called from crop-completion.ts and crop-zones.ts; no explicit invariant asserts zone stands inherit population/downforce/depth effect fields from the parent work order. | engine/crop-completion.ts#applyCropWorkOrderCompletion; engine/crop-zones.ts (:506/:523); engine/state/invariants-extra.ts (no parity assertion) | Add an invariant in engine/state/invariants-extra.ts asserting zone stands inherit population/downforce/depth effect fields from the parent work order. | A zoned planting produces stands whose establishment factors match the parent order. | A single-field planting is unaffected. |

## Now resolved since the prior v6 audit (source-verified, not open)

| ID | Prior sev | Current-source observation | Evidence class |
|---|---|---|---|
| SP-03 | Low | crustingStandFactor still uses 'loam' but is explicitly marked deprecated with new work directed to crustingEmergenceLossFraction; live callers pass actual texture. | source-verified |

Continuity: each resolved item was re-read this session and removed from the open set rather than silently dropped.

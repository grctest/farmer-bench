# Stage 6 — Label gates

Tools: `spray_field`, `activate_work_order`, harvest/re-entry paths.

| Element | Evidence (source-verified) |
|---|---|
| Booking gate (non-destructive) | createSprayWorkOrder: LABEL_VIOLATION blocks from checkStandardSprayBlocks/checkZoneSprayBlocks (:1958-2002), LABEL_RATE_EXCEEDED + DUPLICATE_SPRAY at tool layer (field-work.ts:401-438), applySprayLabelChecks warnings recorded not blocking (:2003-2022). Rejections return original state — retry after fixing rate/stage/wind is non-destructive |
| Engine authority | checkApplicationLabel (application-constraints.ts:521+): crop/stage window, annual rate, buffer, wind (DRIFT_MIN_WIND_MPH 5 in lat), rainfast, PHI, plant-back (:612), REI (:641-645). Labels table CROP_PROTECTION_LABELS (:696-769) 5 products; protectionProductLabel conversion sets reiHours=12 for all (:813) |
| Activation | Operator qualification/certification, machine capability, REI entry: reiEntryBlocked + reiOverrideConsequence (application-constraints.ts:1422-1434: supervisor id required, throws otherwise; illness/violation logged). REI_OVERRIDE_MODES = blocked|supervisor_override only (foundation-seams.ts:100-103) |
| Completion stamps | REI 12h unified (crop-operations.ts:1035-1063), plantBack per label (:919-929,1064-1081), herbicideCarryover += rate/max×0.25 |
| Supervisor override consequences | Expired stock override → recordViolation + EXPIRED_STOCK_APPLIED notice at completion (:1219-1241); uncleanOverride → recordContamination (sprayer hygiene, out of scope mechanics but gate live) |
| Phase/horizon | Booking M/A/E; plant-back/rei day rollover handled (day>365 → next year :921-929); PHI via label check at harvest paths (lat) |
| Observation | buildObservation publishes strict:true spray-label readout (lat compliance-trade.md:33); blocks carry enablingTool |
| file:symbol | work-order-label-checks.ts#applySprayLabelChecks/#checkStandardSprayBlocks; application-constraints.ts#checkApplicationLabel/#reiOverrideConsequence/#CROP_PROTECTION_LABELS |
| Evidence | source-verified |
| **Gate verdict** | **Pass (source)** — gates differ at booking vs activation vs completion by design and are disclosed; REI uniformity is a simplification (all labels 12h), not a divergence defect |

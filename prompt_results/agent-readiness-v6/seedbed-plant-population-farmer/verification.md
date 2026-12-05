# 57 Verification

Runtime **not re-probed** (no tests/lint/typecheck/lat check/scripts/providers). Claims source-verified / historical (SP-01/SP-02/SP-03 prompt notes) / committed-artifact (README).

## Symbol existence (source-verified)
- Registries: `fieldWorkToolEntries` (`registry/field-work.ts:269` plant_field), `schedulerToolEntries`, `observabilityToolEntries` (`get_field_status:458`, `get_replant_advice:2611`, `get_soil_status:2186`), `w3ReadToolEntries` (`get_seed_population_guide:349`) — present.
- `seedRateSeedsPerAcre` (`catalog/seed-populations.ts:203`), `plantingSeedbedFactor`, `downForceEstablishmentFactor` (`crop-interventions.ts:51,113`) — present; saturation caller passes actual `field.soil.saturation` (`crop-completion.ts:982`).
- `createPlantingWorkOrder`, `createOperationWorkOrder`, `maybeActivateCropWorkOrder`, `bindRunnableCropWorkOrder`, `activateOperationWorkOrder` — present (files in stage 4).
- `applyCropWorkOrderCompletion` (`crop-completion.ts`), `createCropStand` (`phenology.ts`) — present; plant-effect fields (depth/downforce/target) carried in effectData and written to stand (`crop-completion.ts:1079-1089`), zone fanout preserves them (`zone-fanout.ts:248-250`).
- `crustingEmergenceLossFraction`, `frostKillFactor`, `replantTriggered` (`timing-curves.ts:481,248` + triggers `:510+`); `crustingStandFactor` deprecated delegating (`:233-245`) — SP-03 resolved confirmed. `createAgronomySystem` (`agronomy.ts:1151`, wired `systems.ts:176`).
- `growingCropValueCents` (`crop-valuation.ts:47`), `isTrafficable`/`soilTrafficabilityReason`/`fieldCapacityMmForTexture` (`soil.ts`, consumed in planting + scheduler), `runScheduler` (`scheduler/index.ts`) — present.
- `buildObservation`, `fieldDecisionProjection` (`observe-alerts.ts:2902`), `noticeEnablingTool` (`:3392`), `postLedgerEntry`, `computeNav` (`scoring.ts:782`), `assertStateInvariants` — present.

## Negative checks (source-verified absence)
- `targetPlantsPerAcre` absent from `get_field_status` handler in observability.ts (SP-01).
- No phantom NAV path from queued/proposed orders (scoring iterates stands).
- No separate public seedbed-preparation tool (preparation is tillage state).

## Disposition
- SP-01: still open (Medium). SP-02: half-resolved — supplied-mismatch hard blocks added; omission bypass remains (Medium). SP-03: resolved.

## To upgrade
Operator-authorised probe: guide-rate plantings with/without custom target on corn (seeds/ac) and soybean (lb/ac), assert stand potential equality; crusting rain event → emerged stamp; thin stand → alert + replant within window; NAV before/after completion unchanged by queued order.

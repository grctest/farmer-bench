# Verification - sprayer-hygiene farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Registry/schema/dispatch path (`registry.ts`, `dispatcher.ts`,
  `tool-validation.ts`, `registry-types.ts`).
- `sprayerHygieneToolEntries` and `manage_sprayer` (full read), including
  `registerSprayer`, `recordSprayResidue`, `changeoverReason`,
  `sprayChangeoverRefusal`, `cleanSprayer`, `disposeRinsate`,
  `recordContamination`, `contaminationFactor`, `notifyPollinators`,
  `pollinatorNoticeActive`, `inventoryPesticide`, `storageEfficacyFactor`,
  `sprayEfficacyMultiplier`, `sprayerHygieneAlerts`, `drainSprayerForLayUp`.
- Work-order gate/completion: `createSprayWorkOrder`, `applySprayWorkOrder`,
  `sprayEfficacyForField`, `agronomy.ts` call site.
- Label/resistance: `CROP_PROTECTION_LABELS`, `checkApplicationLabel`,
  `LABEL_VIOLATION_CODE`, `CROP_STAGE_LADDER`, `stageAllowed`,
  `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours`,
  `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`, `sprayThresholdBlock`,
  `applySprayLabelChecks`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`,
  `BLOCKING_LABEL_REASONS`, `isBlockingLabelReason`.
- Drift/complaints/Night: `driftDepositionFactor`, `driftComplaintRisk`,
  `recordNeighbourComplaint`, `adjustNeighbourStanding`,
  `applySprayDriftComplaints`, `inspectionLotteryNight`.
- Observation/durability: `buildObservation`, `assertSprayerHygieneState`,
  `assertStateInvariants`, `computeNav`, `scoreFarmRun`.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- `application-constraints.ts` and `community.ts` were read around the cited symbols, not in full.
- `inspectionLotteryNight` was read via its call site and header, not line by line.
- Persona profitability: **not established**.
- `lat check` was not run: batch rules forbid the full check chain and the
  `lat` binary is not installed here.

## Queries used

- grep `recordContamination|contaminationFactor|sprayChangeoverRefusal|changeoverReason|recordSprayResidue`
- grep `sprayEfficacyMultiplier|sprayEfficacyForField`
- grep `EXPIRED_LOT_MARKER|productExpiryDay|expiryDay:`
- grep `resistanceFactorAfterSpray|RESISTANCE_SAME_MODE_TRIP|sprayThresholdBlock`
- grep `driftDepositionFactor|driftComplaintRisk|recordNeighbourComplaint|adjustNeighbourStanding|applySprayDriftComplaints|inspectionLotteryNight`
- python read of `input-schema-fallbacks.json` for `manage_sprayer` keys
- reads: `sprayer-hygiene.ts` (engine, full), `registry/sprayer-hygiene.ts`
  (full), `crop-operations.ts:1030-1080,1320-1370`,
  `registry-work-orders.ts:1790-2040`, `agronomy-spray-efficacy.ts` (full),
  `work-order-label-checks.ts:1-320`, `community.ts:640-700`,
  `input-market.ts:1040-1120`.

## Evidence summary

| Claim | Class |
|---|---|
| Registration validated against owned delivered machine | source-verified |
| Changeover gate only for registered machines (S36-R3) | source-verified |
| Rinsate disposal idempotent, bounded, priced | source-verified |
| Apiary id unvalidated, notice coverage (S36-R1) | source-verified |
| Storage record unlinked from sprayed inventory (S36-R2) | source-verified |
| Year-boundary truncation (S36-R4) | source-verified |
| Label checker non-climate weather (S36-R5) | source-verified |
| Drift/complaint/Night chain live | source-verified |
| Persona profitability | not established |

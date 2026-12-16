# Verification - sprayer hygiene

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `sprayerHygieneToolEntries`, `fieldWorkToolEntries`, `sprayThresholdBlock`, `PRODUCT_MODE`, `registerSprayer`, `changeoverReason`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `notifyPollinators`, `inventoryPesticide`, `storageEfficacyFactor`, `createSprayWorkOrder`, `applySprayWorkOrder`, `pollinatorNoticeActive`, `sprayEfficacyMultiplier`, `sprayEfficacyForField`, `CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `LABEL_VIOLATION_CODE`, `CROP_STAGE_LADDER`, `stageAllowed`, `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`, `applySprayLabelChecks`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`, `BLOCKING_LABEL_REASONS`, `isBlockingLabelReason`, `driftDepositionFactor`, `driftComplaintRisk`, `recordNeighbourComplaint`, `adjustNeighbourStanding`, `applySprayDriftComplaints`, `inspectionLotteryNight`, `sprayerHygieneAlerts`, `assertSprayerHygieneState`.
- Read `notifyPollinators` and `inventoryPesticide` bodies to confirm the two High findings.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
sed -n '771,870p' src/farmbench/engine/sprayer-hygiene.ts
grep -n "changeoverReason" src/farmbench/tools/registry-work-orders.ts
```

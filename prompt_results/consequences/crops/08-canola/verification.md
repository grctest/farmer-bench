# Verification — canola (`canola`)

No runtime probing performed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were executed. No dispatcher probe was authorized; no probe hashes exist. All claims are source-derived or committed-artifact.

## Source checks performed

- Read current `src/farmbench/catalog/data/crops/canola.json` (GDD 5/30/1100; plant Mar 15–Apr 15 / opt Apr 1–15; harvest Jul 25–Aug 15; 60 bu/ac; 1,050¢/bu; 5.5 lb/ac; 0.65; N 80; `fs25_boosted`; rotation interval 2) and the non-test `lat.md/*.md` map plus `README.md`/`CHANGELOG.md`; prior audits used as leads only.
- Grep-verified every cited symbol, including the negative legume claim on both surfaces (`legumeNCreditForCrop` returns 0; `rotationQualityCreditEligibleSuccessor('canola')` false) and the now-live `canolaShatterPct` callers in harvest and alerts.

## Symbols verified live

`legumeNCreditForCrop`, `rotationQualityCreditEligibleSuccessor`, `pollinationSensitivity`, `pollinationSensitivityForEffect`, `beeHazardYieldFactor`, `canolaShatterPct`, `rotationPathogenPressure`, `soilTemperatureGate`, `calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `plantingFrostStandFails`, `frostKillFactor`, `floweringHeatYieldFactor`, `createCropStand`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `headerMismatchOutcome`, `combineLossFromSettings`, `grainHandlingCropIdFor`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `grainGradeAfterDrying`, `settledLotPriceCents`, `buildSettlementTicket`, `advancePestPressure`, `advanceWeedSeedbank`, `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day 365/730: no silent reset of failed stands, compaction, seedbank, pathogen pressure, lot moisture/grade, or receivables; unharvested canola mints no phantom inventory and no phantom N credit.
- Duplicate completion, reflection retry, replay cannot double-post seed, pollination, crop effects, spoilage, or NAV.

## Run identity

Seeds 1/2/3, `standard`, observability `full`, herd, baseline, standard difficulty, pragmatist, 365 days (730 boundary; `realism_v1` crusting + small-seed storage). No probe authorization.

## Items explicitly not verified

- Live dispatcher success; profitability of any canola strategy; exact alert wording; a dedicated crust-alert threshold (filed as F-CA-01).

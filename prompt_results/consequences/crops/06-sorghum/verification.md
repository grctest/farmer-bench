# Verification — sorghum (`sorghum`)

No runtime probing performed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were executed. No dispatcher probe was authorized; no probe hashes exist. All claims are source-derived or committed-artifact.

## Source checks performed

- Read current `src/farmbench/catalog/data/crops/sorghum.json` (GDD 10/38/1300; plant May 15–Jul 5 / opt May 25–Jun 20; harvest Sep 15–Oct 31; 110 bu/ac; 450¢/bu; 70k seeds/ac; 0.85; N 100) and non-test `lat.md/*.md` map plus `README.md`/`CHANGELOG.md`; prior audits used as leads only.
- Grep-verified every cited symbol, especially the explicit-Ky chain: `WATER_STRESS_KY` contains `sorghum:{overall:0.65}` with hedge comment vs corn 1.3/VT 1.5; `waterStressCropIdFor('sorghum') === 'sorghum'`; `waterStressStageFor` maps all sorghum stages to `overall`; live consumer is `etDeficitYieldFactor` via `agronomy.ts`.

## Symbols verified live

`WATER_STRESS_KY`, `waterStressCropIdFor`, `waterStressStageFor`, `kyForCropStage`, `etDeficitYieldFactor`, `waterStressKyDiagnostics`, `lodgingStressFactor`, `plantingFrostStandFails`, `frostKillFactor`, `floweringHeatYieldFactor`, `createCropStand`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `headerMismatchOutcome`, `combineLossFromSettings`, `grainHandlingCropIdFor`, `estimateDrying`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `settledLotPriceCents`, `buildSettlementTicket`, `advancePestPressure`, `advanceWeedSeedbank`, `rotationPathogenPressure`, `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day 365/730: no silent reset of failed stands, compaction, seedbank, pathogen pressure, lot moisture/grade, or receivables; unharvested sorghum mints no phantom inventory.
- Duplicate completion, reflection retry, replay cannot double-post seed, crop effects, spoilage, or NAV.

## Run identity

Seeds 1/2/3, `standard`, observability `full`, herd, baseline, standard difficulty, pragmatist, 365 days (730 boundary; `realism_v1` hot/dry + frost-tail). No probe authorization.

## Items explicitly not verified

- Live dispatcher success; hot-dry vs good-site profit ordering (needs committed artifact); exact alert wording.

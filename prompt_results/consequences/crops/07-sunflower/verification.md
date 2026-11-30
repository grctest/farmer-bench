# Verification — sunflower (`sunflower`)

No runtime probing performed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were executed. No dispatcher probe was authorized; no probe hashes exist. All claims are source-derived or committed-artifact.

## Source checks performed

- Read current `src/farmbench/catalog/data/crops/sunflower.json` (GDD 6.7/38/1200; plant May 1–Jun 15 / opt May 10–30; harvest Oct 1–Nov 10; 2,200 lb/ac; 25¢/lb; 22,000 seeds/ac; 0.9; N 50; `fs25_boosted`; rotation interval 2) and the non-test `lat.md/*.md` map plus `README.md`/`CHANGELOG.md`; prior audits used as leads only.
- Grep-verified every cited symbol, including the two previously-missing live callers: the sunflower sclerotinia branch (`crop.id === 'dry_bean' || crop.id === 'sunflower'`) and the bird-damage fold (`birdDamagePct` + US No. 2 cap at ≥20%) in `crop-completion-harvest.ts`.

## Symbols verified live

`sclerotiniaDiseasePressure`, `sclerotiniaTimingGrade`, `pollinationSensitivity`, `pollinationSensitivityForEffect`, `beeHazardYieldFactor`, `birdDamagePctForExposure`, `rotationPathogenPressure`, `headerMismatchOutcome`, `createCropStand`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `grainHandlingCropIdFor`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `grainGradeAfterDrying`, `settledLotPriceCents`, `buildSettlementTicket`, `specialtyIdentityGates`, `identityPreservedSettlementCents`, `CONTRACT_GATED_CROPS` (alias) + `CONTRACT_DISCOUNTED_CROPS`, `advancePestPressure`, `advanceWeedSeedbank`, `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day 365/730: no silent reset of failed stands, seedbank, Sclerotinia pressure, lot moisture/grade, or receivables; unharvested sunflower mints no phantom pounds.
- Duplicate completion, reflection retry, replay cannot double-post seed, pollination, crop effects, spoilage, or NAV.

## Run identity

Seeds 1/2/3, `standard`, observability `full`, herd, baseline, standard difficulty, pragmatist, 365 days (730 boundary; `realism_v1` pollination + head-rot seams). No probe authorization.

## Items explicitly not verified

- Live dispatcher success; profitability of any sunflower strategy; exact alert wording.

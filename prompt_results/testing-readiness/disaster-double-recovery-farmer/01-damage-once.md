# Damage applied once

## Scope

Hail, frost and heat factors must reduce yield and quality once, not once per claim.

## Design expectation

- `lat.md/crops.md#Planting timing and weather losses` — `frostKillFactor`, `floweringHeatYieldFactor` and `hailDamageFactor` price weather damage to the stand.
- `lat.md/information-programs.md#Insurance` — year-end settlement measures shortfall against APH; a claim is a payout, not a second weather event.
- `lat.md/scoring.md#Failure attribution` — unmitigated loss stays a state outcome; a response/claim must not rewrite it.

## Source path checked

- Factors: `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `#floweringHeatYieldFactor`; `src/farmbench/engine/yield.ts#hailDamageFactor`.
- Application: `src/farmbench/engine/agronomy.ts` folds hail (`hailQualityFactor`), frost (`gradedFrostFactor`) and flowering heat (`floweringHeatFactor`) into the tick `quality` inputs once per phase.
- Accumulation: `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` → `src/farmbench/engine/phenology.ts#advanceCropStandTick` → `dailyQualityProduct` on the Night close → `seasonQualityIndex` for `cumulativeQuality`. Values are averaged by `sensitivities`; a tick is never counted once per claim.
- Claim paths: `src/farmbench/tools/registry/insurance.ts#report_crop_loss` only writes policy claim fields (`claimLossDay`, notice, hold, documents); `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` only posts receivables/scheduling; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` settles cash from persisted yield. None mutates `cropStand`.

## Runtime probe (seed 1)

- A corn stand (`F-001`) was given one full day with `physicalQuality = hailDamageFactor(0.8, 'vegetative') = 0.44`.
- Result: `dailyQuality` and `cumulativeQuality` moved from `1` to `0.8721183934261898` (a weighted six-channel mean, not `0.44`), `qualityHistory` length 1, `biologicalYieldPerAcre` 3.52.
- `report_crop_loss` returned `OK` and left `cropStand` byte-identical.
- `claim_disaster_aid` returned `OK` (120,000c) and left `cropStand` byte-identical.
- A repeat `claim_disaster_aid` returned `CLAIM_DENIED` (shared cap now exhausted); no second payment.

## Observed state changes / rejection codes / score effects

| Action | State effect | Result |
|---|---|---|
| One hail day on stand | quality `1 → 0.872…`; cumulative quality tracked | expected single-day factor |
| `report_crop_loss` | policy claim fields only; stand unchanged | `OK; claimReadiness(day 365)=ready` |
| `claim_disaster_aid` | 120,000c receivable, 45-day schedule; stand unchanged | `OK` |
| Repeat `claim_disaster_aid` | none | `CLAIM_DENIED` |
| NAV / score | no second quality or yield write observed | no compounding |

## Verdict

**Pass.** Weather damage is applied once per phase into the stand's quality product, and neither a crop-loss notice nor a disaster-aid claim re-applies factors or rewrites yield/quality.

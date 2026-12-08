# Verification — minimum-input flower farmer

Setup: seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed** (no dispatcher probe; no `bun test`, no check chain, no model provider).

## What was verified (source-first)
- Flower identity/units/grade ladder: `flower-contract.ts:16-62`, `schemas.ts:59-71`.
- Direct seeding is a real path; transplants are optional (`transplants.ts#TRANSPLANT_CROPS:51-60`).
- Harvest settlement and cooler gate: `crop-completion.ts#applyFlowerHarvestCompletion:1368-1660`.
- Labour posting: `labor.ts#postFlowerCutLabour:233`.
- Lean grading: `postharvest.ts:90-91,482-586`, `value-added-processing.ts#gradedLotSaleGate:345`.
- Holding: `storage.ts#holdFlowers:1283-1391`, `flower-quality.ts#advanceFlowerQuality:153-209`, `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT`.
- Night decay: `crop-quality.ts:1232-1320`.
- Sale/margin: `direct-channels.ts#directPremiumPct`, `#directCapacityRemaining`, `markets.json:100-132`, `market-sale-paths.ts#settledLotPriceCents`.
- Input withholding: `agronomy.ts#fieldPestQuality`, `phenology.ts#dailyQualityProduct`.

## What was not verified
- Any runtime dispatcher path (probe not authorized).
- Actual low-input vs high-input margin under one seed.
- Cooler-free sale of bunches through any outlet other than cull.
- Flower-specific grade degradation from withheld inputs.

## Search queries (scoped)
- `grep holdFlowers|holdingMode|hold_flowers in src/farmbench`
- `grep cut_flowers|sunflower_flowers in src/farmbench/**/*.ts`
- `grep NO_COOLER|advanceFlowerQuality in src/farmbench/engine`
- `grep fieldPestQuality|dailyQualityProduct in src/farmbench/engine`
- `grep flower|bunch|ornamental in src/farmbench/engine/state/nav.ts` → none.

## Evidence summary
| Class | Count | Examples |
|---|---|---|
| source-verified | 6 findings | MI-01..MI-06 |
| committed-artifact | 0 | none |
| runtime-probed | 0 | not authorized |
| historical | prompt notes | "still open" notes treated as leads |

## Stale-reference check
The prompt premise "no flower crop id, no stem/bunch unit, no no-cooler holding state" is now partly stale: flower ids, the bunch unit and no-cooler *decay math* exist. What is genuinely missing is a no-cooler *action* (`hold_flowers`), which is reported as MI-01.

## Enhancement pass

Re-verified against current source (no runtime, no dispatcher probe, no `bun test`, no lat CLI):

- MI-01 confirmed: `storage.ts:1317-1324` gates `hold_flowers` on `flowerCoolingGate`; `flower-quality.ts:145-146,160-176` supports no-cooler decay.
- MI-02 confirmed: `crop-completion.ts:1445-1477` queues the harvest with `COOLING_REQUIRED`; cooler capital `infrastructure-assets.ts:344`.
- MI-03 confirmed: `agronomy.ts:984-1071`, `phenology.ts:740-778,792-813` are generic.
- MI-04 confirmed: `storage.ts:1347-1368` writes setpoints only; `crop-quality.ts:1253-1264` re-derives the mode.
- MI-05 confirmed: `nav.ts:78-80` -> `scoring.ts:1647-1662` has zone/lot/head lines only.
- MI-06 confirmed: fallback labour line at `crop-completion.ts:1595-1626`.
- NEW-01: harvest writes `holdingTempC`/`holdingRhPct` without `storageStructureId` (`crop-completion.ts:1479-1486,1548-1550`), capacity is enforced only in `hold_flowers` (`storage.ts:1325-1336`, `infrastructure-assets.ts:480-522`), and load counts only linked lots (`infrastructure-assets.ts:375-389`).
- Resolved-list ID collisions (MI-04 labour ledger, MI-06 cull outlet) annotated as historical numbering; the open findings keep their IDs.

Queries/reads used: `grep holdFlowers|holdingMode|hold_flowers in src/farmbench`; `grep NO_COOLER|advanceFlowerQuality in src/farmbench/engine`; `grep flower|ornamental in nav/scoring`; `grep flowerCoolerCapacityGate|flowerCoolerLoadBunches|FLOWER_COOLER_CAPITAL_CENTS`; direct reads of `storage.ts` 1270-1391, `flower-quality.ts` 120-229, `crop-completion.ts` 1360-1649, `crop-quality.ts` 1225-1334, `infrastructure-assets.ts` 280-539, `scoring.ts` 1605-1662, `nav.ts` 1-80.

Evidence-class summary: source-verified for all re-checks and NEW-01; no committed-artifact, runtime-probed or historical claim was added. What could not be re-verified: actual cooler capacity behaviour at harvest or realized margin without a dispatcher probe.

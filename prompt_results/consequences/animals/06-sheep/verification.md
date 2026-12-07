# Verification — sheep

## Fixed identity
seed `1` (repeats 2, 3 intended), ruleset `standard`, opening "standard diversified farm",
observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for multi-year memory). **Runtime not
re-probed**; no tests/lint/typecheck/`lat check`/provider were run.

## Verified from source (file:line)
- `animal-enterprises.ts`: `WOOL_KG_PER_HEAD` 3.5 (:30), `WOOL_CENTS_PER_LB` 113 (:31),
  `woolGradeForHerd` (:43), `livestockProductLotAmounts` (:159), `shearWool` (:268-317).
- `livestock-processing.ts`: `sheepCarcassGrade` (:402), `sheepCarcassGradeForHerd` (:427),
  `processorDeliveryAcceptance` (:964), `auctionSale` (:677), `cullSettlementCents` (:589).
- `grazing.ts`: rest 21 (:81), residual 8 (:83), overgraze 0.9 (:87), parasite gain 0.05
  (:112), decay 0.95 (:114), sheep manure 1 kg (:142), `grazePaddock` (:243),
  `restPaddockGrowth` (:322), `advancePaddocksNight` (:379), `checkRotation` (:449).
- `livestock-nutrition.ts`: copper constants (:81-113), `applyMineralTick` (:134),
  `supplementMinerals` (:209), `assessCopperPoisoning` (:528).
- `livestock-husbandry.ts#fleeceConditionGrade` (:1978), `#lamenessScoreForHerd` (:2018,
  called at :553).
- `species-husbandry.ts`: chores (:177), `performSpeciesChore` (:275), Night (:928).
- `livestock-sale-gate.ts#livestockSaleGate` (:405).

## Queries used (rg patterns)
- `export function (shearWool|woolGradeForHerd|livestockProductLotAmounts|shearingYield)|export const (WOOL_KG_PER_HEAD|WOOL_CENTS_PER_LB)`
- `export function (grazePaddock|restPaddockGrowth|checkRotation|penManureKgPerDay|...)|export const (PARASITE_GAIN_PER_GRAZE_DAY|...)`
- `export (function|const) (COPPER_DISEASE_ID|...|applyMineralTick|...)`
- `lamenessScoreForHerd|fleeceConditionGrade|applyMineralTick|penManureZoneSpread|assessBunkSpace`
- `parasiteLoad`

## Could not verify
- `src/farmbench/engine/care.ts` (unreadable here) — `careStatus`, `daysSinceShear`,
  `recordCareTask` are treated as **unverified**.
- Live copper caller chain, disease spread, predation settlement, and NAV/scoring were not
  re-read.
- `engine/scenario.ts` and `catalog/data/animals/animals.json` are unreadable here, so the
  catalog row (feeds/products/cap) is prompt-supplied.

## Evidence-class summary
source-verified: wool clip/grading/valuation, carcass grade, pasture/parasite arithmetic,
copper constants, chore/shear guards.
committed-artifact: within-flock disease, guardian-dog reduction, pen remediation,
processing fees.
runtime-probed: none.
historical: catalog marketing claims, prior audit context (none present).

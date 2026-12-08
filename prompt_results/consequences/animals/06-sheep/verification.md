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

---

## Enhancement pass

Re-verified against current source (source-verified, no runtime):

- S-01: `shearWool` lot fields confirmed at `animal-enterprises.ts:304-313`; the egg cold
  chain it compares with is `species-husbandry.ts:1018-1063`. A second wool-lot producer
  exists at `tools/registry/animal-care.ts:641-651`, so the fix was widened.
- S-02: `WOOL_CENTS_PER_LB = 113` (`animal-enterprises.ts:31`) feeds the lot book value
  (`:287-289`; `animal-care.ts:636-638`), while sale revenue is catalog base price x
  quantity x grade/welfare multipliers (`registry-livestock-sales.ts:1102-1109`). Scope
  corrected.
- S-03: `woolGradeForHerd` still passes `moistureTaint = false` (`animal-enterprises.ts:48`);
  the tainted branch is live in `fleeceConditionGrade` (`livestock-husbandry.ts:1996-2002`).
- NEW-01: `husbandry_task shear` appends a wool lot and increments
  `productUnits`/`productUnitsByProductId.wool` (`animal-care.ts:641-666`); the collect
  path accepts `sheep: ['wool']` (`registry-livestock.ts:425-429`) and mints a lot from the
  bucket (`:448-475,1887-1993`). `shearWool` does not touch the bucket
  (`animal-enterprises.ts:268-317`), confirming the divergence.
- `care.ts` was read in this pass (`daysSinceShear` :390, `careStatus` :402,
  `herdIsNeglected` :456, `recordCareTask` :517), retiring the earlier "unreadable" caveat.
- Sheep carcass grade/gate mismatch re-checked: `sheepCarcassGradeForHerd`
  (`livestock-processing.ts:427-436`) ignores withdrawal/clinical sickness, but
  `livestockSaleGate` refuses first (`:405-692`), so it stays a latent seam.

Could not re-verify: live copper caller chain, NAV/scoring settlement, and any 365/730-day
runtime outcome (runtime not re-probed).

Read/grep queries in this pass: `shearWool|woolGradeForHerd|WOOL_CENTS_PER_LB`,
`productUnitsByProductId?.wool|'wool'`, `DAILY_COLLECT_PRODUCTS|resolveProductUnitDraw`,
`traceabilityComplete|residueTestRequired|lotSourceHerdIds`, `sheepCarcassGradeForHerd`,
`export (function|const) (careStatus|herdIsNeglected|daysSinceShear|recordCareTask|...)`;
full reads of `animal-enterprises.ts:1-120,245-344`, `animal-care.ts:520-759,1370-1429`,
`registry-livestock.ts:410-566,1760-1999`, `registry-livestock-sales.ts:530-599,900-1269`,
`livestock-processing.ts:300-459`, `livestock-husbandry.ts:1955-2034`,
`species-husbandry.ts:1000-1079`, `food-safety.ts:40-169,370-449`, `care.ts:1-80`,
`livestock-growth.ts:40-219`, `calibrated-livestock.ts:35-164`.

Evidence-class summary for the pass: source-verified 4 findings; runtime-probed none;
committed-artifact unchanged; no finding invalidated. Verdict unchanged: Partially
functional.

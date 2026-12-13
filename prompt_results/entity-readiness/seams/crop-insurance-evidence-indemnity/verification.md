# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source (`realism_v1` where configurable)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** - no dispatcher probe, no test run, no model provider.

## Design documents read

All 57 non-test Markdown files directly under `lat.md/`, plus root `README.md`
and `CHANGELOG.md`, with focus on `enterprise-economics.md#Upkeep, insurance, and lending`,
`compliance-trade.md#Documents and label constraints`,
`information-programs.md#Insurance`, and `finance-night.md#Insurance and payroll`.

## What was verified (source-verified)

- `enroll_insurance` policy authority (`tools/registry/insurance.ts:181-420`).
- `claimDocumentsFiledForCrop` (`insurance-engine.ts:1076-1092`) and the
  `report_crop_loss` refusal path (`tools/registry/insurance.ts:419-690`).
- `cropClaimReadiness` (`insurance-engine.ts:1160-1186`) and both callers.
- `indemnityCents`/`indemnityCentsFromPolicy` (`insurance-engine.ts:373-411`).
- Day-365 settlement `insuranceSettlementNight`
  (`finance/insurance-night.ts:131-365`) and its ordering in
  `finance-system.ts:176`.
- Prevented planting filing (`tools/registry/insurance.ts:693-940`) and
  settlement (`insurance-engine.ts:681-827`, called from
  `finance/lending-night.ts:116`).
- NAV fold (`scoring.ts:1063-1068`).

## What could not be verified

- Any runtime behaviour: whether a seeded 365-day run produces a PP + crop-loss
  pair, the exact fine amount a run would post, whether the fraud branch or the
  double payment occurs in practice. Source arithmetic shows both are possible;
  it cannot show a dispatcher path succeeds.
- Calibration of APH, coverage and PP factors (provisional per source notes).
- The full invariant set for insurance state (read, not executed).

## Commands / queries used

`grep` tool and `grep -rn`/`sed` reads:

```text
cropClaimReadiness|claimDocumentsFiledForCrop|indemnityCents|indemnityCentsFromPolicy
settleDuePreventedPlanting|preventedPlantingClaimKey|preventedPlantingPaidKey|preventedPlantingAcresKey
preventedPlantingCumulativeKey|preventedPlantingPolicyAcresKey|preventedPlantingDedupeKey
insuranceSettlementNight|settlementSweepsNight|settledYear|pp_paid
coverageVoidForFilings|plantedAcres|insuredAcres
```

No `bun test`, no check chain, no dispatcher or model-provider run, no `lat check`.

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all four findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | the prompt's resolved notes (CIE-01/02/03, one day-365 posting) were re-checked against current source |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.

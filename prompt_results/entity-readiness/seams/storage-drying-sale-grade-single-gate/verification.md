# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source (`realism_v1` where configurable)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** - no dispatcher probe, no test run, no model provider.

## Design documents read

All 57 non-test Markdown files directly under `lat.md/`, plus root `README.md`
and `CHANGELOG.md`, with focus on `crops.md#Crop quality and rotation memory`,
`marketing-channels.md#Elevator and freight`, `crops.md#Yield and harvest` and
`invariants.md`.

## What was verified (source-verified)

- Bin mixing `binMixingDecision` (`storage-logistics.ts:1190-1233`) and its
  callers (`storage.ts:2661-2705`, `market-system.ts:644-650`).
- Night decay `advanceStoredCropQuality` (`crop-quality.ts:1218-1592`) and its
  caller (`agronomy.ts:2147-2153`); grain shrink `grainNightShrinkLoss`
  (`drying.ts:723-750`) in `market-system.ts:625-751`.
- Drying authority `dryGrainLot` (`drying.ts:783-940`) and the `dry_batch`
  handler (`storage.ts:1073-1705`), including once keys, fuel burn and cash.
- Aeration `aerateGrainLot` (`drying.ts:2140-2260`) - it does rewrite moisture
  and grade, not only a target.
- Shared grade and hold gates `effectiveGradeForLot` (`drying.ts:1383-1479`),
  `lotGradeHoldQuarantineBlock` (`food-safety.ts:553-588`), `lotConsumptionBlock`
  (`:858-920`), and their outlet callers.
- Specialty settlement `settle_specialty_contract` (`markets-specialty.ts:811`,
  `:1259-1305`) - no gate call.
- Settlement ticket `buildSettlementTicket` (`elevator.ts:929-1043`) and the
  elevator handler's reconciliation (`logistics.ts:1982-2000`).
- NAV inventory fold (`scoring.ts:805-812`, `:924`).
- Test-weight authority `publishedTestWeightBandForCrop`
  (`crop-quality.ts:2616-2635`).

## What could not be verified

- Any runtime behaviour: whether the 365-day run reaches terminal state,
  whether a specialty settlement of a heating lot actually occurs in a seeded
  run, the realised economic gain. Source-derived reads establish the bypass;
  they cannot prove a dispatcher path succeeds.
- Exhaustive enumeration of every sale outlet in the game; the grain outlets
  named in stage 4 plus donation/feed/salvage were inspected.
- Whether the moisture double-charge in F2 is material for typical lots.

## Commands / queries used

`grep` tool and `grep -rn`/`sed` reads:

```text
dryGrainLot|effectiveGradeForLot|binMixingDecision|advanceStoredCropQuality|buildSettlementTicket
lotGradeHoldQuarantineBlock|lotConsumptionBlock|settledLotPriceCents|lotQualityPricingInputs
dryingFeePaidCents|elevatorDryingFeeCents|NO_DRYER_FUEL|refuel_dryer
aerateGrainLot|aerationEquilibriumTargetPct
settle_specialty_contract|postSpecialtySettlement
```

No `bun test`, no check chain, no dispatcher or model-provider run, no `lat check`.

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and both findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | the prompt's resolved notes (warehouse-receipt gate, mixing from lots, once-charged drying, Night regrade, test-weight authority) were re-checked against current source |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.

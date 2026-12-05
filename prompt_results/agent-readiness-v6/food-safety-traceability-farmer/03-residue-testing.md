# Stage 3 - Residue testing

## Scope

Distinguish the read-only safety status from the buyer test embedded in sale paths,
and verify tested products, lot-stable seeded outcomes, foreign-matter risk, fines,
violations, buyer standing and non-destructive retry.

## Trace

- **Static product authority.** `RESIDUE_TESTED_PRODUCTS` plus any `processed_*`
  id (`engine/food-safety.ts:19-30`, `:47-51`). A caller cannot opt a product out.
- **Stable draw.** `residueTestOutcome` derives its RNG coordinate from
  `rngPhaseCoordinate(0, 'stable', kind, productId:lotId)`
  (`engine/food-safety.ts:226-241`), so the same lot draws the same result on every
  retry regardless of day or phase. A persisted result short-circuits the draw
  (`:209`).
- **Risk inputs.** Residue risk is 0.65 when withdrawal is active, 0 otherwise;
  foreign-matter risk is 0.2 only when the lot is untraceable
  (`engine/food-safety.ts:188-192`). Sale paths reject untraceable residue-tested
  lots before the draw (`registry-livestock-sales.ts:661-674`), so foreign-matter
  risk is reachable mainly on the neighbour/donation outlet where traceability is
  relaxed for raw products (`engine/community.ts:421-431`).
- **Aggregate test.** `residueTestAcrossLots` tests every lot with positive
  quantity and sums per-lot fines (`engine/food-safety.ts:299-350`); an empty first
  lot cannot hide a contaminated second one.
- **Persistence.** `withPersistedResidueResults` (`engine/food-safety.ts:353-371`)
  is called by the `sell_product` pre-test (`registry/markets.ts:859`) and the lab
  tool (`registry/food-safety-residue-lab.ts:146`). It is not called by
  `sellLivestockProduct`'s own test.
- **Fines and standing.** `sellLivestockProduct` posts one fine per
  product/lot/year key and records a violation, then always reduces
  `livestock_buyer` standing by 10 (`registry-livestock-sales.ts:723-805`).
  `run_residue_test` charges the 1,500c fee and can post the same 30,000c fine
  (`food-safety-residue-lab.ts:145-227`).
- **Read vs test.** `get_food_safety_status` never reveals a seeded outcome; it
  reports present withdrawal, lineage and hold state only (`w3-read-tools.ts:480-481`).

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| buyer test in `sell_product` | markets entry, phase `M/A/E` | markets pre-test then `sellLivestockProduct` | persists `residueTestResult` on lots, fine, violation, standing | none | `inventory[].residueTestResult`, `marketSalePaths.residueFinePosted`, `counterpartyStanding` | rejection payload with `failedLotIds`, `riskPct`, `fineCents` | fines/cash posting; NAV residue bucket reads persisted results | `src/farmbench/tools/registry/markets.ts` (pre-test); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Effective partial; Recoverable fail |
| `run_residue_test` | one `observe` entry, `M/A/E`, closed schema requiring `lotId`+`testKind` | `runResidueTest` | persists result, posts fee and possible fine | none | `inventory[].residueTestResult`, `residueFinePosted` | result, `alreadyTested`, `feeCents`, `fineCents` | professional_fees/cash; fines/cash | `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` | source-verified | Exposed pass; Reachable pass; Executed pass |
| `cancel_residue_test` | one `observe` entry, `M/A/E` | `cancelResidueTest` | none | none | reads persisted result | `ALREADY_TESTED` or `UNKNOWN_LOT` only | none | `food-safety-residue-lab.ts#cancelResidueTest` | source-verified | Observable pass; recovery limited by design |

## Gate assessment

- **Exposed/Reachable/Executed:** pass for the lab tools and the embedded buyer test.
- **Effective:** partial. The draw is lot-stable and the static product set is
  authoritative. However the `sell_product` pre-test computes withdrawal with
  `matchingWithdrawalActive` and no source-herd ids (`markets.ts:852-856`), which
  triggers the species-wide fallback. Its result is persisted before
  `sellLivestockProduct` re-checks lineage-specific withdrawal. A clean lot can
  therefore be stamped failed because another herd of the same species is inside a
  withdrawal, and the stamp is permanent (see FS37-H1 and H-37-1).
- **Observable and recoverable:** fail. There is no re-test or clear path for a
  failed non-honey lot: `cancel_residue_test` deliberately never erases a result,
  `run_residue_test` returns `alreadyTested` with fee 0, and every sale/consumption
  gate reads the persisted failure. Disposal at 2,500c is the only cure
  (`engine/food-safety.ts#disposeRefusedLot`). A retry of the rejected sale is
  otherwise non-destructive to inventory but docks buyer standing by 10 each time
  (FS37-M2).
- **Settled and durable:** pass for fine-once keying; the standing dock is the
  exception.
- **Repeatable and economical:** not established.

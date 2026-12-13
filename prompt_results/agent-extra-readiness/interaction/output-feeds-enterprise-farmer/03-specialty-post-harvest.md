# Stage 3 - Specialty post-harvest

Prompt stage 3: trace `processHarvestLot`; does specialty processing mint one
sellable lot without duplicating the source?

## What works

`processHarvestLot` (`src/farmbench/engine/postharvest.ts:433-650`) has a live
caller: the `process_harvest_lot` tool
(`tools/registry/crop-animal-expansion.ts:105-130`, call at `113`).

- **No second pass on the same lot**: the `alreadyWorked` guard refuses a lot
  that already carries `gradedAtYearIndex`, `gradedShelfLifeDays`,
  `sourceLotId` or `processedFromLotId` (`456-470`). A graded lot cannot be
  re-graded, and the raw source cannot be graded twice from the same units.
- **Unique output id**: the graded id starts at `<lot>-GRADED` and gains a
  suffix while the id already exists (`565-575`), so a partial intake followed
  by another pass cannot duplicate an inventory id.
- **One output lot**: `gradedLot` keeps the source product and unit, carries
  `keptUnits` and a premium-inclusive value, grade from persisted truth,
  dated shelf-life stamps and `sourceLotId` lineage (`578-592`).
- **Source cleared exactly once**: the raw lot is dropped when fully consumed,
  otherwise reduced by `consumedUnits` with its remaining value
  (`585-595`). No zero-quantity lot is written.
- **Settlement**: labour/utilities cost plus the grade premium are posted
  (premium as inventory debit / other_income credit), and cash is reconciled
  (`594-620`).
- **Capacity**: a per-line/day kg map bounds the pass (`490-530`) and is
  pruned across days (`490-500`).

## What is broken or missing

1. **OF-02 - trim loss is never settled.** The raw lot loses the value of all
   consumed kg (`remainingValue = valuePerKg * (lotKg - consumedKg)`,
   `552-557`), but the graded lot is valued at `valuePerKg * keptKg * (1 + premium)`
   (`547-552`), where `keptKg = consumedKg * (1 - trimLossPct)` rounded down
   (`538-545`). The inventory posting is only the premium (`594-620`). The
   difference, `valuePerKg * (consumedKg - keptKg)`, disappears from lot
   valuation with no matching `losses` posting: at a 3% trim (wash/pack) that
   is ~3% of the consumed lot value silently written off, and the ledger
   inventory account no longer agrees with the sum of lot values.
2. **OF-05 - the graded-lot sale gate is not applied on the elevator, contract
   and filled-order paths.** `gradedLotSaleGate`
   (`engine/value-added-processing.ts:442-470`) blocks expired and
   withdrawal-active graded lots, but it is only called at specialty outlets -
   `tools/registry/market-channels.ts:851` and `engine/community.ts:437`. The
   ordinary grain sale path calls only `finishedGoodSaleGate`
   (`tools/registry/markets.ts:228`), which returns `null` for any lot whose
   product is not `processed_*` (`engine/value-added-processing.ts:512-513`),
   and `sellSpotLot` settles at `engine/markets.ts:1052` with no graded gate.
   Contract settlement (`engine/marketing-contracts.ts:1262`) and filled market
   orders (`engine/market-system.ts:1789`) go through the same ungated call. An
   expired graded lot is therefore blocked at one outlet and accepted at
   another.
3. **Graded lots lose the source herd id (OF-04).** `gradedLot` copies
   `seedLotId` and `sourceLotId` but not `sourceHerdId` (`578-592`), so
   `gradedLotSaleGate` derives an empty herd list and scans *every* herd's
   withdrawals (`442-470`) - conservative, but it can block a lot from a clean
   herd because an unrelated herd is under treatment.

## Fix

- Post the trim loss: add a `losses` debit / `inventory` credit for
  `round(valuePerKg * (consumedKg - keptKg))` in the same ledger entry, or
  capitalise it into the graded lot by valuing at `consumedKg` instead of
  `keptKg` (OF-02).
- Apply `gradedLotSaleGate` inside `sellSpotLot` (or every outlet wrapper)
  before settling, so all sale paths share one gate (OF-05).
- Copy `sourceHerdId` (and origin) onto the graded lot (OF-04).

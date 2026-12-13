# Stage 6 - Settlement: are final moisture and heat damage in bushels and revenue?

## What works (source-verified)

- Moisture changes settle into the lot: the aeration handler recomputes quantity from the moisture ratio, reprices with `gradeValueRetention`, writes the new moisture and grade, and charges fan cost (`src/farmbench/engine/drying.ts#aerateGrainLot`).
- The dryer path burns real fuel from the persisted tank and posts the fuel cost; the batch is recorded on the drying queue (`src/farmbench/tools/registry/storage.ts`).
- Sale-side economics exist: `storageValueCents` computes gross, shrink, damage and storage cost from moisture, target moisture, price and damage share
  (`src/farmbench/engine/drying.ts#storageValueCents`), and `effectiveGradeForLot` caps suspect lots at `sample`.
- The smoke/heat grade flows to the sale grade, so moisture and grade reach revenue.

## What is broken or missing

- Heat damage cannot reach settlement because the share is always 0 (Stage 5); `damageShare` in `storageValueCents` is a caller input, not fed from the stored heat-damage marker automatically.
- Moisture shrink is computed in several places (storage valuation, drying, sale grading); no single published reconciliation shows input bushels, shrink and final value for a lot.
- Aeration that raises moisture has no guard at settlement: quantity is unchanged while moisture rises (the quantity formula only applies when moisture falls), so value per bushel silently degrades.

## How to fix

1. Feed the stored heat-damage share into sale valuation automatically.
2. Publish a per-lot settlement report (initial bu/moisture/grade, operations, final bu/moisture/grade/value).
3. Refuse or flag wetting aeration at the tool boundary.

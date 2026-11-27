# Withdrawal, residue, and traceability gates

**Gate held: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/compliance-trade.md#Food safety`: "Residue tests, withdrawal periods, and lot traceability gate animal and crop sales."

## Observed implementation

- `src/farmbench/engine/food-safety.ts:42-46` — `residueTestRequired(productId)` is true for `RESIDUE_TESTED_PRODUCTS` and any `processed_` product.
- `src/farmbench/engine/food-safety.ts:54-62` — `herdWithdrawalActive(herd, currentTick)` is true while `startedTick + withdrawalTicks > currentTick`.
- `src/farmbench/engine/food-safety.ts:70-95` — `matchingWithdrawalActive` scopes by source-herd lineage when present, otherwise species-wide; missing lineage for processed goods is a traceability failure handled separately, not a free pass.
- `src/farmbench/engine/food-safety.ts:132-160` — `residueTestOutcome` returns a persisted result when one exists (`:143`), skips testing only when the product is not residue-tested (`:144-151`), and raises foreign-matter risk to 0.2 for untraceable lots (`:126`, `:156-159`).
- `src/farmbench/engine/food-safety.ts:250-275` — sale batching calls `traceabilityComplete(lot)` at `:260` and fails the batch when any lot's test fails (`:269-274`).
- `src/farmbench/engine/livestock-health.ts:92-135` — `checkLivestockSaleAllowed` returns `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining` and `blockingTreatmentId` while any outstanding course remains; per-head `animalIds` scoping is supported (`:105-112`).

## Assessment

All three sale-side gates are present and refuse the sale, rather than merely warn. No path in these files lets a treated animal or untested/untraceable lot be sold silently. No finding specific to this class.

# Longest course and `animalIds` scoping

Covers `lat.md/compliance-trade.md#Food safety` and `lat.md/livestock-systems.md#Disease and
health` (committed-artifact) against source (source-verified).

## Longest course

`withdrawalTicksRemaining` (`src/farmbench/engine/livestock-health.ts:176`) is
`max(0, startedTick + withdrawalTicks − currentTick)`; it throws `ToolInputError` for an
invalid tick. `checkLivestockSaleAllowed` (205) walks every record for the herd, skips
completed courses, and keeps the maximum remaining ticks plus the treatment id that owns
it. `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1706`) does the same over
persisted records, returning `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE` with the blocking id.

## Scoping semantics

`checkLivestockSaleAllowed(..., animalIds?)` narrows a record only when:

- the caller passes `animalIds`, **and**
- that treatment record itself carries a non-empty `animalIds`.

A herd-wide treatment (no ids) blocks every sale regardless of the subset passed. This is
deliberate per-head treatment routing: a record scoped to animals A/B only blocks A/B, and
`treatmentIdsFromRecords` feeds the same ids into SEIR. Passing a subset of *untreated*
ids therefore cannot hide a treatment that was recorded against the whole herd, but it can
exclude animals whose treatment was recorded per-animal. The handler validates that
requested ids are active, unique and known before accepting a scoped sale
(`livestock-cohorts.ts:1739`), so an invented id returns `ANIMAL_NOT_FOUND`.

## Matching-species fallback

`matchingWithdrawalActive` (`src/farmbench/engine/food-safety.ts:74`) checks the source
herds named by a lot first; without lineage it falls back to every herd of the product's
species. A processed product cannot skip the check by naming no source.

## Observed outcome

A mid-withdrawal herd sale is blocked with `WITHDRAWAL_BLOCKED` (or `WITHDRAWAL_ACTIVE` at
the individual gate). A subset clears only when every animal in it is genuinely outside a
recorded course.

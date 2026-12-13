# Findings and fixes

Counts: Critical 0, High 0, Medium 2, Low 0.

## F22-A - Medium - Plan-vs-ledger variance counts only field-stamped harvest repair postings

- **Evidence (source-verified):** `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` (`:253-288`) sums debits whose `postingFieldId(posting) === plan.fieldId`. `#postingFieldId` (`:23-27`) reads the structured `posting.fieldId`, but the only callers that stamp it are two harvest repair postings in `src/farmbench/engine/crop-completion-harvest.ts:285` and `:326`. Seed, fertilizer, chemical, field-work, storage and sale postings are not stamped.
- **Impact:** `get_field_budget` reports a realized cost that omits nearly all field costs, so plan variance and margin variance are materially misleading. (The prior audit's memo-substring description no longer matches current source: the lookup is structured now. The underlying incompleteness remains.)
- **Exact fix:** Stamp `fieldId` on every field-scoped posting at its source - thread `withPostingFieldId` through `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`), planting, input consumption, amendment application and storage/sale for a field-owned lot - or carry `fieldId` in the ledger posting context. Add a coverage assertion that every field-scoped debit in the plan's year is attributed.
- **Positive regression:** Plant, fertilise, spray and harvest one field; `get_field_budget` `realizedCostCents` equals the sum of those debits.
- **Negative regression:** A posting on a different field is excluded from this plan's variance.

## F22-B - Medium - Companion termination banks the full N credit after grazing removed the biomass

- **Evidence (source-verified):** `src/farmbench/engine/intercropping.ts#terminateIntercrop` (`:459`) sets `nitrogenKgHa = profile.nitrogenCreditKgHa` unconditionally. `#grazeCoverCrop` (`:386`) reduces `forageKgHa` to as low as `MIN_COVER_FORAGE_KG_HA` (800) while crediting feed value. The whole-field `cover_mix` path in `src/farmbench/engine/crop-operations.ts:1455-1481` instead scales its credit by the remaining biomass fraction.
- **Impact:** A graze-then-terminate cycle collects feed value and the full profile N credit, double-counting the same biomass. It is bounded to one credit per cover cycle and is off the no-livestock persona path, so it is Medium rather than High.
- **Exact fix:** In `terminateIntercrop`, derive the credit from standing biomass (e.g. `Math.min(profile.nitrogenCreditKgHa, coverCropNitrogenCredit(biomassKgHa))` or `profile.nitrogenCreditKgHa * min(1, forageKgHa / profile.forageKgHa)`), matching the `cover_mix` biomass-fraction rule, and keep the terminated stamp.
- **Positive regression:** Plant vetch, let it stand ungrazed, terminate → full 70 kg/ha credit.
- **Negative regression:** Graze the vetch to the 800 kg/ha floor, then terminate → credit strictly less than the ungrazed case and proportional to remaining biomass.

# Findings and fixes - regenerative no-till/cover-crop farmer

Source-only audit; no runtime probe. F22-01 and F22-B are retained because current source still supports them.

## F22-01 (Medium) - Plan variance sees only two field-attributed postings

- Claim (source-verified): `cropPlanLedgerVariance` (`src/farmbench/engine/crop-plan.ts:261-274`) sums debits where `postingFieldId(posting) === plan.fieldId`. `withPostingFieldId` is called only in `src/farmbench/engine/crop-completion-harvest.ts:515,556` (harvest repair postings). Seed, fertilizer, chemical, field-work, storage and sale postings carry no `fieldId`.
- Effect: realized cost is understated and plan variance is misleading; the regenerative plan's cover/amendment spend is largely invisible to it.
- Fix: stamp `fieldId` on every field-scoped posting (planting inputs, sprays, fertilizer, work-order fuel/wear, storage, harvest haul, field-attributed sale) via the existing `withPostingFieldId`, or compute variance from the work-order/lot ledger joins instead of postings metadata.
- Positive regression: a seed purchase for field F-1 raises that field's realized cost by exactly its debit.
- Negative regression: an unattributed overhead posting stays out of field variance.

## F22-B (Medium) - Graze-then-terminate banks the full cover N credit

- Claim (source-verified): `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:450-462`) banks the flat catalog per-species N credit while `residueKgHa` uses the remaining `field.forageKgHa`. Grazing removed biomass (and returned manure elsewhere) but does not reduce the credit.
- Effect: an agent can graze the cover and then collect the full termination credit - a double benefit from the same nitrogen.
- Fix: scale the banked credit by the share of biomass remaining after grazing (e.g. credit × remainingKgHa / plantedKgHa), or refuse termination credit for a grazed cover and rely on the manure return instead.
- Positive regression: grazing half the cover halves the termination N credit.
- Negative regression: an ungrazed cover banks the full published credit.

# Stage 6 — Animal mutation

The persona needs the sale to remove the correct animals from the correct species cohort. Current source removes head at lot-mint time (`process_livestock`) and, for processor-pickup product sales, again at sale time — but a spot `sell_product` removes no head, and a piglet id would map to no species.

## What works

- `process_livestock` calls `removeHead(state, herdId, headCount)` and records a `transfer` herd movement (`src/farmbench/tools/registry/animal-care.ts:934-942`), so minting a `beef-calf` or `pork` lot genuinely consumes the right herd's head count before any sale.
- `sellLivestockProduct` removes head from `state.livestock` when a processor pickup is scheduled and a species maps (`registry-livestock-sales.ts:794-826`): it finds the first herd of `productSpecies` with enough head and decrements it, rejecting a scoped dead id elsewhere via the sale gate.
- `speciesForLivestockProduct` correctly maps `beef-calf → beef_cow_calf` and `pork → swine` (`registry-livestock-sales.ts:85-89`), so a processor-pickup sale debits the intended species.
- Inventory book value is removed proportionally in the same handler (`:766-791`).

## What is broken or missing for an AI agent

- **Spot sales remove no head.** Head removal is guarded by `pickupItem !== null` (`registry-livestock-sales.ts:812`), i.e. only `schedulePickup:true` / `channel:'processor'`; a plain spot sale consumes the minted lot but leaves the herd intact. Since `process_livestock` already removed head this is not a double-count today, but it means the sale tool alone is not an animal-mutation action.
- **No piglet species mapping** (`registry-livestock-sales.ts:94-95`); even if a piglet lot were minted, a processor-pickup sale would set `headRemoved = 0` and schedule a pickup with `species: 'piglet'`.
- **Whole-herd selection is first-fit.** `findIndex(herd.speciesId === productSpecies && herd.head >= headRemoved)` (`:807-811`) picks the first eligible herd, not the cohort the lot came from; multiple same-species herds can debit the wrong one.

## How to fix

- Carry `herdId` on the minted lot from `process_livestock` and debit that specific cohort on pickup sale; fall back to species mapping only when absent.
- Add `piglet → swine` to the mapping once the catalog row exists (Stage 2/3).
- Return `headRemoved`, `herdId` and `speciesId` in `sell_product` result data so an agent can reconcile the mutation.

## Evidence

Source-verified: `animal-care.ts:934-942`; `registry-livestock-sales.ts:794-826,766-791,812`; `registry-livestock-sales.ts:75-97`. Runtime probe unavailable (F-09).

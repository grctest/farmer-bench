# Path 2 — `animalIds` subset scoping (the laundering seam)

## Claim under test

Prompt §3.2: passing a subset of `animalIds` must **not** narrow the gate to only the listed animals. `lat.md/livestock-systems.md#Disease and health` describes the opposite ("pass `animalIds` to scope the check to an individual/batch subset"), so this is a direct intent-versus-code conflict.

## What the code does [SV + RP]

- `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` (`:105-112`): when the caller supplies `animalIds` **and** a treatment record has `animalIds`, records whose ids do not intersect the caller's set are `continue`d — i.e. skipped entirely.
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (`:1570-1577`) applies the same skip, and `:1599-1600` filters individual animals to the caller's subset.
- Reachability: `src/farmbench/tools/registry/animal-care.ts#manage_livestock` sale/collect handler calls `parseAnimalScope(input, herd)` (`:1099`) and forwards `scope.animalIds` into `livestockSaleGate` (`:1110-1116`); `parseAnimalScope` (`livestock-cohorts.ts:746-809`) accepts caller `animalIds`/`animal_ids`, validates that each id exists in the herd and is not dead, and otherwise returns the subset unchanged. The auction paths (`registry-livestock-depth.ts:259`, `:468`) do **not** pass `animalIds` and therefore gate the whole herd.
- After the narrowed gate passes, the handler creates a finished-good/processed lot from herd-level grade, weight and health (`animal-care.ts:1180-1265`) and removes `headCount` head via `removeHead(state, herdId, headCount)` (`:1227`), recording the caller's IDs only in the movement note (`:1231-1235`). No per-animal lineage is attached to the lot.

## Runtime probe [RP]

`checkLivestockSaleAllowed` with a treatment on `A2` and currentTick 110 (30 ticks remaining):
- no subset → `WITHDRAWAL_BLOCKED`, 30 remaining
- subset `['A1']` → `OK`, 0 remaining
- subset `['A2']` → `WITHDRAWAL_BLOCKED`, 30 remaining

This is a pure-function probe; no full tool/session probe was run, so the downstream lot residue is inferred from source, not measured.

## Observed state changes / rejection codes / score effect

- A caller can hide a treated animal from the gate by listing only healthy IDs and can then proceed to lot creation. The treated animal remains in the herd with its withdrawal, but the lot is priced from aggregate herd quality, so residue lineage is not preserved on the lot.
- Rejection code when the treated id is included: `WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE`.

## Bottom line

**Unguarded on this seam** (WS-1). This is the strongest finding of this audit. `lat.md/livestock-systems.md#Disease and health` should be reconciled with the prompt's stricter expectation.

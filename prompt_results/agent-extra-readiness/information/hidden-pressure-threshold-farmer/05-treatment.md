# Stage 5 — Treatment

Question: do `spray_field` and `install_wildlife_control` mutate state and charge the ledger?

## What works

- `src/farmbench/engine/wildlife.ts#installWildlifeControl` checks duplicates, the per-field cap, cash, computes the catalog cost per acre, and returns a persisted `WildlifeControlRecord` with id, efficacy window and condition; the `install_wildlife_control` tool then posts the ledger entry (source-verified, lines 660–730 and `tools/registry/wildlife.ts`).
- `spray_field` is a full work-order path with the label gate and settlement in `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; it affects pest guilds, not the vertebrate pressure directly.
- `controlEfficacy` decays with time and the damage factor reads `wildlifeDamageRemainingForSpecies`, so an installed control really reduces damage.

## What is broken or missing

- Nothing at this stage; both are real mutations.

## Evidence

- Source-verified: `wildlife.ts` lines 660–730; `crop-operations.ts#applySprayWorkOrder`.

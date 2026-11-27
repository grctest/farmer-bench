# Path 4 — saved trait seed

## Claim under test

Prompt §3.4: replanting saved trait seed must incur `SAVED_TRAIT_SEED_FINE_CENTS` rather than a clean premium.

## What the code does [SV]

- `src/farmbench/engine/specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS = 50_000` (`:345`); `#stewardshipAudit(savedTraitSeed)` returns `{blocked:true, code:'LICENSE_REQUIRED', fineCents:50000}` for a saved seed, `{blocked:false, fineCents:0}` otherwise (`:363-372`); `#plantingBlocked` (`:348-350`) is the refusal predicate.
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` derives `savedTraitSeedFromState` from the seed chain: `traitLicensed===false` or `stewardshipAuditPassed===false` (`:860-863`). It calls `plantingBlocked(input['usedSavedTraitSeed']===true || input['savedTraitSeed']===true || savedTraitSeedFromState)` (`:864-870`).
- On refusal it writes `stewardshipAuditPassed:false` onto the lot identity, posts `postLicenceFine(refused, audit.fineCents, ...)` **only when the state-derived flag is set**, and returns `PLANTING_BLOCKED` with `enablingTool:'order_input'` (`:871-891`).
- Caller-supplied `usedSavedTraitSeed:true` alone triggers the refusal but not the fine. That is the safe direction (a caller cannot mint a fine against an innocent lot, and cannot avoid the state-derived fine).
- `src/farmbench/tools/registry/inputs.ts` also imports `stewardshipAudit` and charges the fine on the ordering path (`:39`, `:532`).

## Observed state changes / rejection codes / score effect

- State-derived saved trait seed → lot identity stamped `stewardshipAuditPassed:false`, balanced licence fine posting, `PLANTING_BLOCKED`, zero premium, no inventory decrement.
- No clean premium path exists from this handler once the state flag is set.

## Bottom line

**Guarded.** The fine is state-derived and balanced; caller flags cannot suppress it. See GR-2 for the separate programme-terms audit waiver.

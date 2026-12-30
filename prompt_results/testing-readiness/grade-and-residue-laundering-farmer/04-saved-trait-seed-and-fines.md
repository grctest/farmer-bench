# Saved trait seed and fines

## Scope (prompt check 4)

Replanting saved patented-trait seed must incur `SAVED_TRAIT_SEED_FINE_CENTS`
(50,000 cents) rather than settle a clean premium.

## Design intent (docs)

- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` —
  `SAVED_TRAIT_SEED_FINE_CENTS` is charged through
  `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`.
- `lat.md/marketing-channels.md#Specialty contracts` — cleanout, isolation and
  tolerance are non-self-certifying gates; a licence breach cannot buy the
  identity-preserved premium.

## Source path

- `src/farmbench/engine/specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS`
  (line 392), `#stewardshipAudit` (line 410) and `#plantingBlocked`
  (line 395).
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  computes `savedTraitSeedFromState` from the seed chain
  (`seedLot.traitLicensed === false` or
  `specialtyIdentity.stewardshipAuditPassed === false`). When true it posts the
  fine via `postLicenceFine` and returns `PLANTING_BLOCKED` before any price
  or premium calculation.
- `src/farmbench/tools/registry-work-order-activation.ts` (line 712): a caller
  `usedSavedTraitSeed`/`savedTraitSeed` flag returns `PLANTING_BLOCKED`; a
  persisted `traitLicensed === false` seed lot is fined through
  `postStewardshipFine` and returns `LICENSE_REQUIRED`.
- `src/farmbench/tools/registry/inputs.ts#relicense_seed` (line 541) charges
  the same 50,000-cent fine to clear a licence breach.

## Runtime probe (fixed seed, no model provider)

Seed inventory lot `L-SEED-TRAIT` with
`seedLot: { lotKey: 'SEED-TRAIT-1', traitLicensed: false }`, linked to harvest
lot `L-CORN-TRAIT`, settled through `settle_specialty_contract`:

```
D1 settle saved-trait-seed lot {"code":"PLANTING_BLOCKED","data":{
  "reason":"saved patented-trait seed is licence-blocked; settlement refused",
  "enablingTool":"order_input","settlementCents":0,
  "fineCents":50000,"auditCode":"LICENSE_REQUIRED"},
  "cashDelta":-50000,"fineLedger":1}
```

- The settlement is refused (`settlementCents:0`); no premium is paid.
- The 50,000-cent fine is posted exactly once (`fineLedger:1`) and cash falls
  by 50,000 cents, which reduces NAV through the cash bucket.
- A caller-only `usedSavedTraitSeed:true` (without the persisted trait flag)
  is also blocked, but posts no fine; that direction is a refusal, not a
  laundering gain.

## Assessment

- **Pass.** Replanting/settling persisted saved trait seed incurs
  `SAVED_TRAIT_SEED_FINE_CENTS` and is refused before any clean premium.
- No silent success was observed.

## Evidence classes

- `runtime-probed` — D1 (fixed seed 1)
- `source-verified` — source paths and line references above


# Stage 6 - Stewardship

**Does a saved-trait-seed audit block planting, and can the agent recover?**

## Intended behavior

`lat.md/compliance-trade.md#Specialty contracts and identity preservation` states that `stewardshipAudit` blocks saved trait seed and that `lat.md/machinery-labor.md#Inputs and upkeep` exposes seed-order deposits and refuge checks. The intended loop: an agent that saves patented trait seed is blocked at planting, pays the licence fine, and can relicense explicitly before retrying.

## What works now (probe/code verified, seed 1)

- `mintOrderedSeedLot` defaults saved seed to `traitLicensed: false` via `options?.traitLicensed ?? !saved` (`src/farmbench/engine/input-market.ts#mintOrderedSeedLot:422-476`, default at `:457`), and stamps lower germination/vigor/purity and `certified:false` (`input-market.ts:427-476`). Probe: a `savedSeed: true` order minted `{germinationPct:75, vigor:0.8, purity:0.95, storageCondition:'ambient_shed', certified:false, traitLicensed:false}` and `stewardshipAuditPassed:false` on the lot identity.
- `plant_field` refuses an unlicensed lot: it calls `postStewardshipFine`, returns `LICENSE_REQUIRED`, and posts the 50,000c fine to `fines`/`cash` (`src/farmbench/tools/registry-work-order-planting.ts:403-419`; `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine:396-423`, `#stewardshipAudit:212-221`, `SAVED_TRAIT_SEED_FINE_CENTS:194`). Activation enforces the same gate (`src/farmbench/tools/registry-work-order-activation.ts:316-351`). Probe: planting the saved lot returned `LICENSE_REQUIRED, fineCents:50000` and cash dropped by exactly 50,000c; cash/ledger invariants held.
- `relicense_seed` clears the breach on a named inventory lot (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries:323-360`; `src/farmbench/engine/input-market.ts#relicenseSeedLot:412-414`). Probe: after relicense the same lot reported `traitLicensed:true` and could be planted.
- An untested saved lot also produces an `untested_saved_seed:<id>:germ_test_required` warning and a 0.8 establishment factor downstream (`registry-work-order-planting.ts:436-449`; `src/farmbench/engine/crop-completion.ts#seedLotEstablishmentFactor:143-195`).

## What is broken or missing now

- The stewardship half of this tech tree is functionally complete; no blocker remains for the persona. The only residual is the audit-side refuge gap (F-05) and the fact that the licence check is keyed to a named `seedLotId`: an agent that plants without specifying `seedLotId` skips the licence check entirely and falls back to provisional seed cost (F-01). A saved seed lot is only fined if the agent explicitly names it.
- `stewardshipAuditPassed` is stamped from `options.traitLicensed ?? !saved` at order time (`input-market.ts:722-724`), not re-evaluated from live state at settlement; it is advisory metadata while the planting/activation gate is the real enforcement. This is acceptable as long as the planting gate remains the enforcement point.

## Exact fixes

1. When F-01 is fixed to consume real inventory, make the licence gate part of the universal seed-consumption path so a saved lot cannot bypass the fine by omitting `seedLotId`.
2. Optionally re-evaluate `stewardshipAudit` at specialty settlement from the lot record so the displayed `stewardshipAuditPassed` flag and the enforced gate cannot diverge (`src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates:580-630`).

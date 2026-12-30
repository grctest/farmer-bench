# 06 — Stewardship

Stage verdict: **Partially functional with a live compliance bypass** (source-verified).

Named seed lots, `savedSeed`, `germTested`, `relicense_seed` and the 50,000-cent stewardship fine exist. But the licence is caller-declared on the order (`traitLicensed`), so a `savedSeed:true, traitLicensed:true` order skips the fine and the planting refusal; and when the lot is not named in the plant call, the auto-selected unlicensed lot bypasses the `LICENSE_REQUIRED` check entirely.

## Complete trace

| Field | Value | Evidence class |
|---|---|---|
| Public tools | `order_input` (seed-lot options), `relicense_seed` (`inputs.ts:516`), `plant_field` / `createPlantingWorkOrder` (`registry-work-order-planting.ts:668`) | source-verified |
| Seed-lot options | `order_input` reads `savedSeed|saved_seed|farmSaved`, `germTested|germ_tested`, `traitLicensed|trait_licensed`, `germinationPct`, `vigor`, `purity`, `storageCondition`, `harvestYear` (`inputs.ts:266-367`); schema includes all spellings (`input-schema-fallbacks.json` `order_input`) | source-verified |
| Lot minting | `mintOrderedSeedLot` (`input-market.ts:538-592`): `traitLicensed` defaults to `!saved`; caller value is written verbatim (`:573`); certified dealer seed gets a current germ test; `savedSeed` defaults to `germination 75`, `vigor 0.8`, `purity 0.95`, ambient shed | source-verified |
| Persisted identity | `placeInputOrder` writes `seedLot` and `specialtyIdentity` including `stewardshipAuditPassed: (options.traitLicensed ?? !savedSeed) !== false` (`input-market.ts:867-885`); delivered to the inventory lot by `deliverDueInputOrders` | source-verified |
| `relicense_seed` | handler (`inputs.ts:517-596`) finds the lot, charges `stewardshipAudit(true).fineCents` = `SAVED_TRAIT_SEED_FINE_CENTS` 50,000 (`specialty-contracts.ts:392,410`), posts `losses` debit / `cash` credit, sets `seedLot.traitLicensed=true` through `relicenseSeedLot` (`input-market.ts:528`) and adds a `licensingReceipt` marker | source-verified |
| Planting refusal/fine | `createPlantingWorkOrder` (`registry-work-order-planting.ts:1214-1237`): only when **`seedLotId` is supplied**, if `lot.seedLot.traitLicensed === false` it calls `postStewardshipFine` (50,000c) and returns `LICENSE_REQUIRED` with `enablingTool:'relicense_seed'` | source-verified |
| Auto-selected lot | `resolveSeedInventory` (`registry-work-order-planting.ts:452-527`) and `seedLotsForPlantOrder` (`input-market.ts:1382`) sum all matching lots without checking `traitLicensed`; `requireSeedInventoryForPlantOrder` (`input-market.ts:1420`) likewise | source-verified |
| Activation re-check | `activateCropWorkOrderCore` (`registry-work-order-activation.ts:706-748`) repeats the licence check only when `plantEffect.seedLotId !== undefined`; a caller-supplied `usedSavedTraitSeed/savedTraitSeed` boolean can self-trigger `PLANTING_BLOCKED` | source-verified |
| Settlement audit | `specialtyIdentityGates` (`specialty-contracts.ts:1212-1279`) sets `audit = terms.requiresStewardshipAudit !== true || record.stewardshipAuditPassed === true`; `deriveIdentityRecord` (`markets-specialty.ts:309-370`) derives `savedTraitSeed` from `seedLot.traitLicensed===false || specialtyIdentity.stewardshipAuditPassed===false` and calls `stewardshipAudit` | source-verified |
| Untested saved seed | planting adds `untested_saved_seed` warning and the 0.8 establishment factor when no current germ test exists (`registry-work-order-planting.ts:1269-1279`) | source-verified |
| Ledger/NAV | fine posts `fines` debit / `cash` credit (`specialty-contracts.ts:646-675`); `relicense_seed` posts `losses` debit / `cash` credit (`inputs.ts:550-570`) | source-verified |
| Observation / alerts | `LICENSE_REQUIRED` names `enablingTool:'relicense_seed'`; `untested_saved_seed` warning in the plant result | source-verified |

### Bypass 1 — caller-forged licence

`order_input { product:'seed-corn', quantity: …, savedSeed:true, traitLicensed:true }` produces a lot with `seedLot.traitLicensed=true` and `specialtyIdentity.stewardshipAuditPassed=true`. The plant-time check (`lot.seedLot?.traitLicensed === false`) never fires, and the settlement audit sees a passing stamp. The 50,000c fine and the `LICENSE_REQUIRED` refusal are avoided. Evidence class: source-verified.

### Bypass 2 — auto-selected unlicensed lot

`order_input { product:'seed-corn', quantity: …, savedSeed:true }` (default `traitLicensed:false`) stores the lot. `plant_field` without `seedLotId` (or with a `seedLotId` different from the saved lot) passes `seedLotsForPlantOrder` and is consumed; `createPlantingWorkOrder` only inspects the licence inside the `seedLotId !== undefined` branch, so no fine and no refusal. `activateCropWorkOrderCore` repeats the same name-only check. Evidence class: source-verified.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Pass — options, relicense and refusal codes exist and are registered | source-verified |
| Reachable | Pass — order options and relicense are reachable | source-verified |
| Executed | Partial — named-lot path works; auto-selected path skips the gate | source-verified |
| Effective | **Fail** — caller `traitLicensed` makes the audit a caller label, not a persisted truth | source-verified |
| Observable/recoverable | Pass — `LICENSE_REQUIRED` names `relicense_seed`; warning for untested saved seed | source-verified |
| Settled/durable | Partial — audit consumes the same caller-forged flag | source-verified |
| Repeatable/economical | **Fail** — the lawful 50,000c relicense is undercut by a free order-time flag | source-verified |

## Findings in this stage

- **SSR-03 (High):** caller-forged `traitLicensed` on `savedSeed` orders, and auto-selected unlicensed lots skipping the plant-time check. Fix: never accept `traitLicensed` from the caller (derive from the SKU's trait status and `savedSeed`); run the licence check in `requireSeedInventoryForPlantOrder`/`consumeSeedInventoryForPlantOrder` for every matched lot, not only `seedLotId`; keep the audit stamp engine-derived.
- **SSR-12 (Low):** `relicense_seed` charges the 50,000c fine even on a lot that is not in breach (it never checks `traitLicensed === false`). Fix: return a no-op/`VALIDATION_ERROR` when the lot is already licensed.
- **SSR-15 (Low):** `germTested` on a `savedSeed` order only stamps a date; `mintOrderedSeedLot` accepts arbitrary `germinationPct`/`vigor`/`purity` from the caller (`input-market.ts:543-566`), so the caller can declare perfect saved-seed quality. Fix: derive the seed-quality fields from engine state or bound them.

No runtime probe was executed for this stage.

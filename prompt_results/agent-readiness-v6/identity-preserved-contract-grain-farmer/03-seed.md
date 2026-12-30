# Stage 3 — Seed

**Verdict: Partially functional (source-verified).** Seed ordering, next-morning delivery, the contract SKU gate, saved-trait detection and the public planting seed-inventory gate all exist. But the refuge rule is inert for every defined programme, and the caller controls the very quality/licence attributes the identity gates later trust.

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default, 365-day horizon. No runtime probe.

## Evidence matrix

| Requirement | Anchor | Evidence | Result |
|---|---|---|---|
| Order catalog seed with variety | `src/farmbench/tools/registry/inputs.ts#order_input` (order 51, `M/A/E`) | catalog product lookup, variety validation and pricing, seed-lot options | Pass |
| Refuge aliases expressible | provider schema + `inputs.ts` | `refuge`, `refuge_acres`, `refuge_total_acres`, `total_acres` in exported schema; handler reads all | Pass |
| Refuge rule | `src/farmbench/engine/input-market.ts#refugeOrderGate` (line 1252) | requires a signed programme document matching `/refuge/i` | **Fail (F25-04)** — no programme publishes one |
| Next-morning delivery | `input-market.ts#placeInputOrder`; `#deliverDueInputOrders` (line 1008 night call) | input delivery scheduled at `clock + leadDays`; delivered at morning tick | Pass |
| Plant before delivery | `requireSeedInventoryForPlantOrder` | `INSUFFICIENT_INVENTORY` with `enablingTool: order_input` | Pass |
| Saved-trait licence gate | `specialty-contracts.ts#stewardshipAudit`, `input-market.ts#mintOrderedSeedLot` | `traitLicensed` defaults false for saved seed; settlement blocks + fines | Pass at settlement |
| Licence recovery | `inputs.ts#relicense_seed` (order 51.15) | sets `seedLot.traitLicensed = true` only | **Fail (F25-07)** — stale `stewardshipAuditPassed: false` remains |
| Caller attestation integrity | `order_input` handler | persists caller `purity`, `traitLicensed`, `savedSeed`, `germinationPct` into the seed lot | **Fail (F25-10)** |
| Approved seed SKU gate | `registry-work-order-planting.ts#createPlantingWorkOrder` (line 1367) | `seedSkuGateMet(programmeId, resolvedLot.productId ?? seedProductId)` | Pass |
| Perspective invariant | `specialtyIdentityGates` / `deriveIdentityRecord` | approvedSku from the persisted seed chain, not caller | Pass |
| Contract requirement at planting | `programmeIdForContract` | programme id resolved from a signed contract only | Pass |

## Trace

### `order_input` (`M/A/E`, order 51, domain `inputs`)

- **Provider-visible schema:** generated `inputActionSchema('order_input')`; includes `product`, `product_id`, `quantity`, `variety`/`variety_id`, `saved_seed`, `germ_tested`, `trait_licensed`, `purity`, `germination_pct`, `vigor`, `storage_condition`, `harvest_year`, `delivery_day`, `refuge`, `refuge_acres`, `refuge_total_acres`, `total_acres` (camel aliases are canonicalised to snake in the provider view).
- **Registration / availability:** `inputsToolEntries`, order 51, domain `inputs`, phase `M/A/E`; provider-visible; available in the opening state.
- **Handler:**
  - Resolves catalog product/supplier; optional variety pricing (`seedProductIdForVariety`).
  - Validates `refugeTotalAcres > 0` and `refugeAcres` within `[0, total]`.
  - For seed products calls `refugeOrderGate(state, product.id, {refugeAcres, refugeTotalAcres})`. Only a non-`OK` result blocks (`REFUGE_REQUIRED` / `REFUGE_SHORTFALL`).
  - Builds seed-lot options (`savedSeed`, `traitLicensed`, `purity`, …) and calls `placeInputOrder`.
- **Engine:** `placeInputOrder` (line 595) mints the seed lot (`mintOrderedSeedLot`, defaults germination 92, vigor 0.92, purity 0.99, `traitLicensed: !saved`), creates a `specialtyIdentity` record with `approvedSkuId: product.id`, optional `refugeAcres/refugeTotalAcres`, and `stewardshipAuditPassed: (traitLicensed ?? !savedSeed) !== false`; schedules an `input_delivery` and debits `prepaid_expenses`/credits `cash`.
  - Saved seed is priced at `SAVED_SEED_PRICE_SHARE = 0.3` of gross.
- **Scheduler/Night:** `createMarketSystem` calls `deliverDueInputOrders` on the daily close (line 1008). Missed deliveries catch up with an `INPUT_DELIVERY_LATE` notice; the delivery mints the inventory lot.
- **Persisted state:** `scheduled` row with `specialtyIdentity`, inventory lot with `seedLot`, `extendedSystems.inputMarket.stock`, ledger entry.
- **Observations:** `get_input_market` returns quote, ETA and `refugeTerms`; `inputMarketObservation` raises `SEED_INVENTORY_SHORTAGE` for active plant orders.
- **Ledger/NAV:** seed cost debited to `prepaid_expenses` (asset) and credited to cash; inventory valued on NAV after delivery.
- **Exact symbols:** `placeInputOrder`, `mintOrderedSeedLot`, `refugeOrderGate`, `refugeRequirementForSeedProduct`, `persistedRefugeAcres`, `seedOrderRefugeCheck`, `deliverDueInputOrders`, `requireSeedInventoryForPlantOrder`.
- **Evidence class:** `source-verified`.

### Refuge logic — why the rule is dead (F25-04)

- `refugeRequirementForSeedProduct` loops `signedSpecialtyContracts`, resolves `SPECIALTY_PROGRAMME_TERMS`, and calls `programmeRequiresRefuge(contract.documents)` and `programmeRequiresRefuge(terms.documents)`, where `programmeRequiresRefuge` tests `/refuge/i` on document ids (line 1161).
- No entry in `SPECIALTY_PROGRAMME_TERMS` contains a document id with "refuge". (Searching the constant yields only the `refuge_record` gate in `specialtyIdentityGates`, which no programme lists either.) Therefore `refugeRequirementForSeedProduct` always returns `undefined`.
- Consequence: `refugeOrderGate` always returns `{code:'OK', data:{required:false}}`; `order_input` never blocks on refuge; `createPlantingWorkOrder`'s `signedRefugeRequirement` is always false; and `get_input_market` advertises a 20% rule that cannot be triggered.
- The settlement `refuge` gate in `specialtyIdentityGates` is only activated if the seed lot carries `refugeAcres` (or a programme lists `refuge_record`). An agent that never attests refuge passes the gate by waiver; an agent that attests a short share is blocked at settlement with no earlier warning.
- **Evidence class:** `source-verified`.

### `relicense_seed` (order 51.15, `M/A/E`) — recovery gap (F25-07)

- Handler: validates `seedLotId`, charges `stewardshipAudit(true).fineCents` (50,000 cents) with `INSUFFICIENT_FUNDS` recovery via `borrow_operating_line`, sets `seedLot: relicenseSeedLot(lot.seedLot)` (only `traitLicensed: true`) and adds `licensingReceipt`.
- Problem: it does not clear `lot.specialtyIdentity.stewardshipAuditPassed` (set false at order time for saved/saved-trait orders). At settlement, `deriveIdentityRecord` computes `savedTraitSeed = seedLot.traitLicensed === false || seedLot.specialtyIdentity.stewardshipAuditPassed === false`, so `stewardshipAudit(true)` still blocks and `settle_specialty_contract` posts another 50,000-cent fine and returns `PLANTING_BLOCKED`. `sample_lot` then also derives `stewardshipAuditPassed: false`.
- **Evidence class:** `source-verified`.

### Caller-controlled seed identity (F25-10)

- `order_input` accepts `savedSeed: true` together with caller `purity` and `traitLicensed`. `mintOrderedSeedLot` uses those values directly (`traitLicensed = options?.traitLicensed ?? !saved`), and `seedIdentity` persists `approvedSkuId`, `stewardshipAuditPassed` and (undeducted) purity.
- `deriveIdentityRecord` later derives `offTypePct = 1 - purity` and `stewardshipAuditPassed` from those records. A farm-saved order declared at `purity: 0.99`, `traitLicensed: true` costs 30% of the dealer price while satisfying `offType` (≤2%) and `audit`.
- **Evidence class:** `source-verified`.

### Seed consumption at planting

- `createPlantingWorkOrder` checks `seedSkuGateMet(programmeId, skuId)` (contract SKU) and `requireSeedInventoryForPlantOrder`.
- Seed leaves inventory only when `maybeActivateCropWorkOrder` binds a runnable machine/operator (`consumeSeedInventoryForPlantOrder`); a `QUEUED` order keeps its seed. On activation/completion `effectData.seedSettled = true`; the scheduler's own plant path (`engine/scheduler/index.ts` line 1466) performs the same consumption when it activates a queued order.
- **Evidence class:** `source-verified`.

## Findings identified in this stage

- F25-04 (High): refuge rule unreachable.
- F25-07 (High): `relicense_seed` recovery incomplete.
- F25-10 (Medium): caller-attested purity/licence on saved seed.


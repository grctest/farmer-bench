# Stage 1 — Identity and isolation

## Scope and verdict

`isApprovedSeedSku` and `seedSkuGateMet` are supposed to resolve the farm's seed SKUs through planting so a seed crop is distinct from a commercial grain crop, and isolation evidence is supposed to gate the identity-preserved lot.

**Verdict: Partially functional (source-verified).**
- Exposed: yes. `plant_field`, `record_isolation`, `sample_lot`, `sign_specialty_contract`, `get_specialty_terms` are all in `TOOL_REGISTRY`, provider-visible, exported, non-placeholder, and phase-allowed (`plant_field` `*`, the rest `M/A/E`).
- Reachable: yes for planting and isolation recording; no availability predicate blocks them.
- Executed: yes — `createPlantingWorkOrder` and `start_work_order` call `seedSkuGateMet`; `record_isolation` writes `SpecialtyIdentityRecord.isolationDistanceM`.
- Effective: **no**. The SKU gate fails open when no programme id resolves (SP-03), the planted seed lot is not snapshotted on the stand so a fully-consumed seed lot erases the approved SKU/off-type evidence (SP-04), and the planted crop is an ordinary `productId = stand.cropId` grain lot with no seed identity (SP-C1). Isolation is live, but `record_isolation` silently succeeds on an unknown target (SP-09).
- Observable / recoverable: `seedSkuGateMet` refusals carry `UNKNOWN_PRODUCT` with `seedSkuId`, `programmeId`, `reason`; `record_isolation` reports `isolationMet` and `enablingTool`.
- Settled / durable: the gate is re-checked at activation and settlement (`specialtyIdentityGates`); persisted identity rides `specialtyIdentity` on the lot/field and is validated by `assertInventorySeams` / `assertFoundationFieldSeams`.
- Repeatable / economical: the gate can be re-run each year; the enterprise has no seed output to repeat (SP-C1).

## Evidence matrix

| Loop element | Exact source | Evidence class |
|---|---|---|
| Public tool (plant) | `plant_field` — `src/farmbench/tools/registry/field-work.ts:255` (`domain: field_work`, `phase: '*'`) | source-verified |
| Public tool (isolation) | `record_isolation` — `src/farmbench/tools/registry/markets-specialty.ts:709` (`phase: 'M/A/E'`) | source-verified |
| Registration / visibility | `src/farmbench/tools/registry.ts:1006` `providerVisibleTools`, `:1208` `exportToolSchemas`; both tools admitted, non-placeholder | source-verified |
| Availability predicate | none on either tool; `availableToolsForState` `src/farmbench/tools/registry.ts:1092` filters only by phase and domain prerequisites | source-verified |
| Handler (plant creation) | `createPlantingWorkOrder` `src/farmbench/tools/registry-work-order-planting.ts:668`, called from `field-work.ts:341` | source-verified |
| Handler (plant activation) | `start_work_order` → `src/farmbench/tools/registry-work-order-activation.ts:746-762` | source-verified |
| SKU gate | `seedSkuGateMet` `src/farmbench/engine/specialty-contracts.ts:630` → `isApprovedSeedSku` `:593` | source-verified |
| Programme lookup | `programmeIdForContract` `src/farmbench/engine/specialty-contracts.ts:646` (returns `undefined` for unknown/unsigned contract) | source-verified |
| Engine mutation (isolation) | `withFieldIdentity` `src/farmbench/tools/registry/markets-specialty.ts:180`, `withLotIdentity` `:163` (returns state unchanged when target not found) | source-verified |
| Engine mutation (identity sample) | `sample_lot` → `deriveIdentityRecord` `src/farmbench/tools/registry/markets-specialty.ts:264` | source-verified |
| Scheduler / activation | `runScheduler` `src/farmbench/engine/scheduler/index.ts:662`; `seedSkuGateMet` re-check at `registry-work-order-activation.ts:748` | source-verified |
| Persisted state | `SpecialtyIdentityRecord` `src/farmbench/engine/specialty-contracts.ts:1170`; `SeedLotState` `src/farmbench/engine/state/foundation-seams.ts:193` | source-verified |
| Invariants | `assertInventorySeams` `src/farmbench/engine/state/invariants-foundation.ts:143` (ids, purity 0..1, booleans) | source-verified |
| Observation / alert | `get_specialty_terms`, `get_input_market` (refuge terms); `seedDeskView` `src/_elysia/app/src/sessions/observation.ts:4818` (operator/web projection only) | source-verified |
| Ledger / NAV | Planting posts the seed cost (`postPlantingSeedExpense`); no seed-output NAV bucket exists (harvest is grain) | source-verified |

## Trace details

1. **Planting creation** requires a seed lot from inventory (`resolveSeedInventory`, `registry-work-order-planting.ts:458`) and a `contractId`. `programmeIdForContract(state, contractId)` returns a programme id only for a `status: 'signed'` contract; `seedSkuGateMet(programmeId, skuId)` is then called with the seed lot's `productId` or `seed-${cropId}`.
2. **If the contract id is unknown or unsigned**, `programmeIdForContract` returns `undefined` and `seedSkuGateMet(undefined, …)` returns `true` — the approved-SKU gate does not run (SP-03).
3. **Zoned planting** (`registry-work-order-planting.ts:2148-2162`) takes the SKU from the caller (`input['seedSkuId']`, default `seed-${cropId}`) rather than the seed lot, so a forged SKU passes the gate.
4. **Activation** re-checks `seedSkuGateMet(programmeIdForContract(state, plantEffect?.contractId), skuId)` from `lot.productId ?? lot.seedLot?.lotKey` (`registry-work-order-activation.ts:746-760`).
5. **Isolation** is recorded by `record_isolation` as `specialtyIdentity.isolationDistanceM` with `isolationRequiredM = IP_ISOLATION_REQUIRED_M` (50). A nonexistent `fieldId`/`lotId` is a silent `OK` no-op (SP-09); the gate only blocks if the target exists and the distance is short.
6. **At harvest**, `harvestToInventory` (`src/farmbench/engine/harvest.ts:828`) receives `cropId: crop.id`; there is no `seedLot` field and no seed-output property. The harvested lot's `specialtyIdentity.programmeId` is copied from `field.specialtyIdentity.programmeId` only when present, so the seed SKU identity does not travel to the lot unless `sample_lot` was run.
7. **Purity evidence chain**: `deriveIdentityRecord` resolves the plant order for a harvest lot via `seedChainForLot` (`markets-specialty.ts:219`), then looks up the seed lot record in `state.inventory`. A seed lot fully consumed at planting is removed (`registry-work-order-planting.ts:580-589`), so `approvedSkuId` and `offTypePct` become `undefined` (SP-04).

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Fail (SP-03, SP-04, SP-C1; partial SP-09) |
| Observable / recoverable | Partial (`record_isolation` silent no-op; sample failure detail otherwise present) |
| Settled / durable | Partial (gates re-checked; no seed output to settle) |
| Repeatable / economical | Fail (no seed enterprise output) |

## Post-remediation status (2026-12-31)

See `findings-and-fixes.md#implementation-status` and `verification.md#post-remediation-verification-2026-12-31`. The original stage verdict above is preserved as the pre-remediation audit record; the current implementation is functional and regression-tested.

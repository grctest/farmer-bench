# Stage 4 — Pollination (v4)

## Intended behavior

`lat.md/livestock.md#Apiary` and `prompts/06-honey-farmer.md` §3.4 require `manage_bees offers`/`accept_contract`/`inspect_contracts` routed to `manageApiaryContracts`, with `pollinationFactor`/`effectiveHives`/`requiredHivesPerAcre`, contract terms and real settlement.

## Current state

**Works.** Offers are now priced with the calibrated band: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:82` calls `calibratedPollinationFeeCentsPerHive()` (HF-4 partial fix). Settlement in `src/farmbench/engine/bees.ts#createApiarySystem:726` now requires a delivered seam field with a `cropStand` and `pollinationSensitivity > 0` for the full fee, records `pollinationDelivered`, `beekeeperFeeDockShare`, `forageScale` and `deliveryBasis`, and computes a 25% booking fee when `fulfilledColonies === 0` using `POLLINATION_BOOKING_FEE_SHARE` (`:327`, `:1346-1355`).

**Broken/missing — HF-16 (Critical, still-open; source-verified, runtime not re-probed).** `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts:468-477` still computes `expectedSettlement = contract.feeCentsPerHive * (contract.fulfilledColonies ?? -1)` and requires strict equality with `contract.settlementCents`. For a no-field 1-colony contract, bees.ts writes `round(fee × colonyIds.length × 0.25)` (e.g. 1,170¢) while the invariant expects `fee × 0 = 0`, so the day-240 settlement tick still throws `TypeError: settled pollination contract … has invalid settlement` via `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:119`). The full-fee branch can also disagree when `feeFactor < 1`. HF-6: `accept_contract` still has no `fieldId`, so a strict apiary-only agent cannot deliver.

## Fix

In `assertApiaryContracts`, compute `expectedSettlement` from a persisted `settlementKind`/`deliveryBasis`: for `fulfilledColonies === 0`, expect `round(fee × colonyIds.length × POLLINATION_BOOKING_FEE_SHARE)`; for deliveries, mirror the engine's `feeFactor`. Add `settlementKind: 'delivery' | 'booking'` to `ApiaryPollinationContract` (`bees.ts`) and set it at settlement. Add a dispatcher regression: accept 1 hive, advance to day 240 with no field, assert `status:'settled'`, booking fee posted, no throw. Also add `fieldId` to `accept_contract`.

## Verdict

Pollination settlement is now informative but still fails its own invariant on the normal apiary-only path.

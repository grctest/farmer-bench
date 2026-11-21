# Stage 4 — Pollination

Pollination contracts are the apiary's non-honey income. This stage checks whether a honey-only farm can accept and settle them and whether the service is actually delivered.

## Intended behavior (lat.md)

- `lat.md/livestock.md#Apiary` says `pollinationFactor` converts effective hives into crop benefit, with `effectiveHives`, `requiredHivesPerAcre` and contract terms in `src/farmbench/engine/bees.ts`.
- `lat.md/tool-plumbing.md#Bees and apiary` routes `offers`, `accept_contract`, `inspect_contracts` through `manageApiaryContracts` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts`).
- `lat.md/enterprise-economics.md#Apiary quality` and `src/farmbench/engine/calibrated-livestock.ts` hold the contract price bands.

## What works now

- **Contract actions are routed.** `invokeApiaryTool` forwards the three contract actions (`apiary.ts:17-25`); all return real reads/mutations. Seed-1 probe: `offers` → `{offerId:'POLL-0-60-240', feeCentsPerHive:4682, maxHives:3}`; `accept_contract(hiveCount:1)` → contract with `colonyIds:['B-001']`, `status:'accepted'`; `inspect_contracts` → the row.
- **Offers are seeded and catalog-backed.** `nextPollinationOffer` (`registry-apiary-contracts.ts:24-77`) builds one offer per nectar season at `pollination_fee_cents_per_colony` (5,000¢ in `apiary.json`) with a deterministic ±10% bid and checks capacity, year and reservations.
- **Acceptance validates inputs.** `accept_contract` (`:121-190`) verifies `offerId`, a positive integer `hiveCount` within `maxHives`, and that enough unreserved living colonies exist. No caller-supplied price is honoured.
- **Settlement pays real cash.** `createApiarySystem` settles accepted contracts at `endDay` night: counts living colonies, computes `feeCentsPerHive × fulfilledColonies`, posts `cash`/`livestock_sales` and sets status `settled` with `settlementCents` (`bees.ts:767-820`).
- **Contracts are invariant-checked.** `assertApiaryContracts` (`src/farmbench/engine/state/invariants-livestock.ts`) validates colony references, overlapping commitments, settlement arithmetic and status; no invariant failure occurred in the 365-day probes.
- **The crop-side factor is wired where crops exist.** `pollinationFactor` (`bees.ts`) is calibrated to required hives/acre and applied to flowering crop stands in agronomy; rented colonies are excluded from `effectiveHives`.

## What is broken or missing now

1. **Contracts settle with no crop and no pollination delivered (HF-6).** Nothing in `accept_contract` (`registry-apiary-contracts.ts:121-190`) or the settlement branch (`bees.ts:767-820`) requires a field, a crop stand, bloom or a colony placed with a `fieldId` seam. A seed-1 contract on `B-001` pays 4,682¢ at day 240 night while the farm has no flowering pollination crop, so `pollinationFactor` does nothing. This is cash for an undelivered service.
2. **Rented colonies stop making honey for the whole contract.** `createApiarySystem` zeroes nectar flow for active contract colonies (`bees.ts:424-428`) and `harvestApiaryHoney` excludes them (`registry-apiary-harvest.ts:36-43`). A 4,682¢/hive contract for 181 days can undercut an unrented hive's honey value; the `manage_bees` description (`apiary.ts:38-39`) says nothing about this trade-off.
3. **Pollination fee uses the catalog, not the calibrated band (HF-4).** `CALIBRATED_APIARY.pollinationContractCentsPerHive` is 6,500–9,000¢ (`calibrated-livestock.ts:282`) but the live catalog pays 5,000¢ (`apiary.json:9`); the seeded bid brought it to 4,682¢. The calibrated constant is re-exported only (`bees.ts:3-8`).
4. **`requireStandPlan` makes reserving a colony awkward (HF-2).** After a contract is accepted, placing the reserved colony fails until a raw `standPlanId` is supplied; `plan_move` and `stand_upkeep` do not unblock it (verified; see `stage-2-establishment.md`).
5. **Standing never records delivery (HF-10).** Settlement updates contract status and cash but not `buyerStanding.deliveredContracts` (`bees.ts:792-797`), so the buyer-relationship premium is disconnected from contract performance.
6. **Provider schema gap is FIXED.** `offerId` and `hiveCount` are now in the exported `manage_bees` schema (verified), so a native tool caller can accept a contract.

## Exact fixes

- Gate settlement on delivery: require a `fieldId` apiary seam naming a field with a pollination-sensitive crop stand in bloom during the contract window (`bees.ts:767-820`, `registry-apiary-contracts.ts:171-181`); otherwise settle a reduced booking fee or reject with an explicit code.
- Surface the honey-vs-pollination trade-off in the `manage_bees` description (`apiary.ts:38-39`) and in `apiaryQuality()` (`foundation.ts:214-248`).
- Wire `CALIBRATED_APIARY.pollinationContractCentsPerHive` into `nextPollinationOffer` (`registry-apiary-contracts.ts:61-76`) or mark the band provisional in `lat.md/livestock.md#Apiary`.
- Increment `deliveredContracts`/`missedContracts` on apiary buyer standing in the settlement branch (`bees.ts:792-797`) and make `manage_bees standing` read-only (HF-10).

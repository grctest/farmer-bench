# Stage 1 — Orientation: what the id scheme promises

## The documented scheme

`lat.md/core-primitives.md#Identifiers` states the contract:

- `src/farmbench/core/ids.ts#ID_PREFIXES` fixes twelve run-local prefixes: `F`, `M`, `I`, `W`, `H`, `L`, `B`, `P`, `C`, `WO`, `POL`, `DOC`.
- `#createId` zero-pads a positive safe-integer sequence to at least three digits, and `#parseId` rejects anything not in canonical `PREFIX-###` form before branding it.
- `#nextSequenceNumber` takes one past the highest existing sequence rather than `length + 1`, "so culling an entity and replacing it cannot mint a duplicate on the next tick".
- `#uniqueNoticeId` suffixes repeated notice bases; `#stableNoticeId` derives a notice id from the event key alone; `#uniquePrefixedId` allocates above the highest id in use; `#nextSequenceAfter` also respects a persisted high-water mark.

`lat.md/invariants.md#Invariant hub` adds that `src/farmbench/engine/state/invariants.ts#assertStateInvariants` enforces "uniqueness across the twelve id collections plus bound machine and operator" on each validated tick, and `lat.md/state-seams.md#Catalog references` says state may never embed catalog objects, with `#assertNoCatalogReferences` enforcing that at the commit boundary.

## What the code actually does

`src/farmbench/core/ids.ts` declares twelve branded kinds, but only three are ever minted through `createId` in production:

| Branded kind | Prefix | Production minter |
|---|---|---|
| field | `F` | `src/farmbench/core/ids.ts#nextFieldId` → `createId('field', …)` |
| herd | `H` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#allocateHerdId` → `createId('herd', …)` |
| workOrder | `WO` | `src/farmbench/engine/scheduler/work-orders.ts#allocateWorkOrderId` → `createId('workOrder', …)` |
| machine | `M` | hand-built in `src/farmbench/core/ids.ts#nextMachineId` as `` `M-${…}` ``, not `createId` |
| implement, worker, lot, bin, parcel, contract, policy, document | `I W L B P C POL DOC` | never minted through `createId`; real ids are heterogeneous strings |

`#parseId` has one caller, `#idSequence`, and `#idSequence` has no caller at all outside `ids.ts` (verified by grep over `src/`). So the parse/brand half of the scheme is published but not load-bearing.

Real opening ids are not the branded ones:

- `src/farmbench/engine/scenario.ts` lines 198–237: inventory `L-001`–`L-004`, herd `H-001`, field `F-001` (line 708).
- `src/farmbench/engine/scenario.ts` lines 113–162: structures `barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence`.
- Starting fleet machine ids are catalog names such as `utility_tractor_75`, `row_crop_tractor_150`, `planter_8row`, `combine_class7` (`src/farmbench/catalog/data/equipment.json#starting_fleet`).
- The starting lease/parcel id is `home_place_40` (`src/farmbench/catalog/data/parcels.json`).

The one place where a branded prefix is shared with an unbranded family is `B`: `ID_PREFIXES.bin` reserves `B`, but no bin id is ever minted with it, while apiary colonies mint `B-###` through `src/farmbench/engine/apiary-gates.ts#allocateColonyId` (line 65). The branded table therefore does not describe the live id authority.

## The real uniqueness authorities

1. **Per-list uniqueness** in `src/farmbench/engine/state/invariants.ts#assertUniqueIds` (lines 1357–1444), backed by the private `#assertUnique` (lines 1508–1512), which throws `TypeError('state contains duplicate <label> IDs')`.
2. **Per-family high-water marks**, each with its own invariant:
   - work orders: `FarmState.workOrderIdSequence`, checked at `invariants.ts` lines 1406–1412 against `scheduler/work-orders.ts#highestWorkOrderSequence`;
   - herds: `extendedSystems.herdIdHighWater`, checked at `invariants-livestock.ts` lines 639–658;
   - colonies: `extendedSystems.apiaryColonyHighWater`, checked at `invariants-livestock.ts` lines 626–637;
   - ledger postings: `ledger.nextPostingSequence`, checked at `invariants.ts` lines 1253–1261;
   - mixing-pad spills: `extendedSystems.mixingPadSpillHighWater`, checked at `invariants-extra.ts` lines 3053–3122;
   - housing: `programsState.funds['housing_seq']` read by `src/farmbench/tools/registry/housing.ts#invokeCreateHousing` (lines 264–272).
3. **Reference-scanned allocators** `nextFieldId` and `nextMachineId` (`ids.ts` lines 221–268), which walk a hand-curated list of state slices.
4. **Notice dedup** `uniqueNoticeId` (`ids.ts` lines 335–340) and the optional `assertNoticeStableIdReemission` boundary check.

## What is exposed, reachable, and functional

- The id helpers are exposed: `src/farmbench/public/core.ts` re-exports `nextSequenceNumber`, `uniqueNoticeId`, `stableNoticeId`, `uniquePrefixedId` and `nextSequenceAfter` (lines 64–69), matching `lat.md/api-barrels.md`.
- The hub is reachable: `assertStateInvariants` is exported from `src/farmbench/public/engine-core.ts` line 155 and called by the dispatcher, facade, persistence readers and `verify-run`.
- The high-water invariants are functional for the five families that have them.
- The branded type surface is not functional as a uniqueness guarantee for the other families: nothing parses or brands their ids, so a typo or a recycled string is only caught by the per-list Set checks.

## Findings originating here

- **F8 (Low):** the branded twelve-kind table is mostly unminted and `idSequence` has no production caller.
- **F6 (Medium):** high-water coverage is limited to five families; the hub has no cross-time identity.

See [findings-and-fixes.md](findings-and-fixes.md).

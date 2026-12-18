# Stage 6 - NAV aggregation

- **Status: partial.** The structures bucket is realizable for `state.structures` entries through `sell_structure` (minus fees), but the registered-infrastructure and manure-facility sub-buckets folded into the same bucket have no realization tool at all.
- Evidence: **source** + **probe** (`--seed 1`).

## Symbols and paths

- `src/farmbench/engine/scoring.ts#collectRawSums` (:766-878), structures fold at :790-796: `sum(structureNavBasisCents) + infrastructureAssetNavCents + manureFacilityNavCents`.
- `#structureNavBasisCents` (:431-437), `#structureWriteDownCents` (:440-458); `#FORCED_LIQUIDATION_HAIRCUTS` prices structures at 0.5.
- `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (:27-40), `#manureFacilityNavValueCents` (:46-58).
- Sale path: `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (`sell_structure`). No infrastructure/manure disposal tool exists: `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (register/inspect/repair/status) and `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` (register/status/haul/sell manure/pile/turn/apply).

## What works (probe)

- `get_nav_breakdown` at opening: holding NAV 22,511,000, `structures` 9,992,382, `environmentalQuality` -2,859,382, with `balanced: true` and `basisLabels.structures = 'basis'`.
- The main structure value really realizes: selling the barn moved cash +2,410,000 and NAV -90,000 (exactly fees), with the structures bucket -3,571,429 and the condition write-down reabsorbed +1,071,429.
- Sale gross and NAV basis share one authority: `structureResaleValueAtCondition` reads `fullResaleValueCents` when stamped (machinery.ts:527-532), and NAV prices that same full basis plus one condition write-down (scoring.ts:431-458).

## What is broken

1. **Part of the bucket has no outlet.** Probe: `infrastructureAssetNavValueCents(run.state)` = 665,000 (two opening assets: grain bin + silo at 70% condition), while the structures bucket is 9,992,382 and the raw structure resale basis sums to 9,327,382. No registered tool sells or removes an infrastructure asset, and `sell_structure` only iterates `state.structures`. The same holds for manure-storage facilities (zero at opening, but growable through `manage_manure register`), which are added to the bucket by `manureFacilityNavValueCents`.
2. **The audit sub-buckets are not published in the NAV component table.** `navComponents` (observability.ts:1399-1426) omits `infrastructureAssetNavCents`, `manureFacilityNavCents` and `complianceLiabilityNavCents`, even though `basisLabels` (from `reconcileNavBreakdown`) names them and scoring.md says the reconciliation rows publish them. An agent cannot see which part of `structures` is the unrealizable part.
3. **A structure sale can strand the infrastructure asset it backs** (stage 2): after the grain-bin sale, the asset stays in the bucket and blocks a rebuild with `HARNESS_ERROR`. NAV then counts an asset whose structure is gone.
4. **Ponds are structures with a sale path but no backing check** (stage 2): the pond's NAV-bearing structure can be sold while the pond stays live, and the pond itself cannot be sold through any tool.

## Fix

- Add a published disposal path for infrastructure assets and manure facilities (or explicitly exclude them from the scored structures bucket and document the basis). At minimum, remove the linked infrastructure asset when its structure is sold.
- Publish the three audit sub-buckets in `navComponents` beside `structures`/`obligations` (they are already in `basisLabels`), so an agent can reconcile what is realizable.
- Add pond and other structure-backed enterprise seams to `structureInUse`, or clear them atomically on sale.

# Stage 2 — Capability and compatibility (cwt/t/short-ton vs bushels)

**Verdict: Fully functional**

## Claim under test

The cellar holds tubers/roots in cwt/t/short-ton, refuses grain by a live gate, enforces capacity from persisted structure state, and `storageOverflowBu` is only a derived bushel-equivalent signal. Unit conversions are integer-safe and consistent; a caller-supplied weight cannot bypass capacity.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `store_root_crop` (storage domain) and `manage_storage`/`store_grain` are provider-visible; no placeholder/shadow duplicate of either (`registry.ts#TOOL_BY_NAME` uniqueness assertion). | source-verified |
| Reachable | `store_root_crop` requires a catalog `grainHandling` profile with `handling_class === 'root'` plus a `root_crop` flag on the crop definition. A grain lot fails `NON_ROOT_CROP`; a bushel lot fails `INVALID_ROOT_UNIT` (`storage.ts#store_root_crop` lines 2877–2911). | source-verified |
| Reachable (no grain bypass) | `store_grain` refuses any non-`bu` lot or non-grain/oilseed profile with `NON_GRAIN_STORAGE_PROFILE` (`storage.ts#store_grain` lines 2463–2477), so a root lot cannot be parked in a grain bin to sidestep root decay. | source-verified |
| Executed (units) | `isRootWeightUnit` admits `cwt`, `t`, `short_ton`; `rootQuantityCwt` converts `t → ×22.046226`, `short_ton → ×20`, `cwt → ×1`; `rootQuantityFromCwt` is the inverse. `rootStoreBuildQuoteCents` rejects non-finite/non-safe integer quotes (`storage-logistics.ts#isRootWeightUnit`, `#rootQuantityCwt`, `#rootQuantityFromCwt`, `#rootStoreBuildQuoteCents`). | source-verified |
| Executed (capacity) | `store_root_crop` computes `lotCwt` from the **persisted** lot quantity, `capacityCwt` from the **persisted** structure capacity, and `occupiedCwt = rootOccupancyCwt(inventory, structureId, lot.id)`. Overfill returns `CAPACITY_EXCEEDED` with `storageOverflowBu` derived at 60 lb/bu (`storage.ts:3022–3048`; `storage-logistics.ts#rootOccupancyCwt`, `#storageOverflowBu`, `#storageCapacityAvailable`). | source-verified |
| Executed (overflow) | `storageOverflowBu` is bushel-denominated and only used for the overflow readout/build capital basis; it never authorises a fill. `storageCapacityAvailable` is a live caller in `storage.ts#enterBin`, `#aerateStorage`, `machinery-logistics.ts`, `forage.ts`, etc.; the root fill path uses the equivalent cwt comparison directly. | source-verified |
| Effective | `rootOccupancyCwt` filters to root weight units linked to the structure, so a mis-assigned grain lot cannot falsely fill a root store. Observation exposes `usedCwt`/`freeCwt`/`capacityCwt` (`observe-views-slices.ts#grainStorageView`). | source-verified |
| Settled | `assertStorageAssignments` enforces `structure.capacityUnit === lot.unit` and `occupied ≤ capacity` on every post-invoke state. | source-verified |
| Sale units | `sell_spot` derives `unitPrice` from the catalog `base_price.unit` when the lot unit is non-`bu`: potato lots price per `cwt` (1,200 c), sugar-beet lots per `t` (4,800 c), not per bushel (`markets-tool-sell-spot.ts#sell_spot` lines 451–476; `catalog/data/crops/potato.json`, `sugar_beet.json`). `rootCwtToBuEquivalent` is confined to overflow display and build quotes. No cwt/bu sale mismatch found. | source-verified |

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `isRootWeightUnit`, `rootQuantityCwt`, `rootQuantityFromCwt` | canonical root weight conversion | source-verified |
| `rootOccupancyCwt` | occupancy from persisted root lots only | source-verified |
| `storageCapacityAvailable`, `storageOverflowBu` | capacity / derived bu overflow | source-verified |
| `store_root_crop`, `store_grain` | live crop-scope gates | source-verified |
| `sell_spot` unitPrice derivation | catalog-unit sale pricing | source-verified |

## Gaps

None. The one caveat from the prompt's failure list — a cwt-vs-bu unit mismatch — is **closed** by the catalog-unit price derivation at `sell_spot` (see *Resolved since prior audit* in [findings-and-fixes.md](findings-and-fixes.md)).

Back to the [pack index](README.md).

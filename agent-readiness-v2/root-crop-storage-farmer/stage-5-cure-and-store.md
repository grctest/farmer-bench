# Stage 5 — Cure and store

**Question:** can the agent put a harvested root lot into curing/storage using catalog storability data, manage capacity, and watch quality decay over nights — without crashing the run?

## Design intent

`lat.md/crop-operations.md#Hauling and storage` describes bin prep, spoilage and capacity. `lat.md/crops.md#Crop quality and rotation memory` says `advanceStoredCropQuality` ages stored quality; `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` records that stored-crop shrink now quantizes to safe-integer lot quantities. `lat.md/tool-catalog.md#Markets and logistics` advertises `store_root_crop` with catalog curing/storability data.

## What works now (verified, seed 1)

- **`store_root_crop` is registered with a usable schema and really mutates inventory** (`src/farmbench/tools/registry/storage.ts:1266-1429`); its schema exposes `lotId`, `structureId`, `unit`, `quantity`, etc. It echoes catalog `storability`, `curingDays`, temperature/humidity and handling notes (`:1411-1417`).
- **Catalog root profiles are correct.** Potato: root class, cure 10-15 °C/95% RH, store 4-10 °C/90-95% RH (`grain-handling.json:270-289`); sugar beet: root class, 10-30 day ventilated clamp (`:182-201`).
- **RC1 shrink crash is FIXED.** `advanceStoredCropQuality` now writes `quantity: Math.round(lot.quantity * keep)` and `valueCents: Math.round(...)` (`crop-quality.ts:435-439`) and filters `lot.quantity > 0` (`:443`). Probe: a real 5,563 cwt potato lot decayed to 5,492 cwt after three nights with `Number.isSafeInteger === true` and no invariant failure; synthetic lots decayed 10,000→9,624 cwt and 400→382 t.
- **RC2 beet storability is FIXED.** `sugarBeetStorability` is catalog-anchored via `rootHoldingDays` (`crop-quality.ts:173-216`) and the beet harvest overlay now writes `storability`, `curingDays`, `storageLossPct` (`:352-379`). Real beet lot probe: `storability:0.858`, `curingDays:20`.
- **RC3 capacity/discovery is FIXED.** `findOrCreateRootStructure` auto-provisions a `ROOT-STORE-N` structure when none is given (`storage.ts:69-98,1336-1341`); all failure results carry `enablingTool:'build_root_storage'` (`:1332,1359,1380`); a root profit lever exists (`profit-opportunities.ts:58-63`); `manage_storage` redirects root profiles to `store_root_crop` (`storage.ts:846-851`). Probe: `store_root_crop {lotId}` with no structure returned `OK`, `createdStructure:true`.
- Cwt/t capacity conversion is real (`rootQuantityCwt`, `CWT_PER_*`, `storage.ts:41-105`); `deliverySlots` are deduplicated with `new Set` (`:1418-1424`), fixing the v1 duplicate-slot cosmetics.
- Grain drying is **not** required for roots: `sell_spot` reports `dryingFeeStatus:'not_applicable'` and `scaleShrinkQuantity:0` for root lots (probe; gates are `lot.unit === 'bu'`-scoped).

## What is still broken or missing

1. **NEW-1 (Critical): unit mismatch kills the run.** `isRootWeightUnit` treats `cwt`, `t` and `short_ton` as interchangeable (`storage.ts:45-48`) and capacity is normalized to cwt, so `store_root_crop` happily stores a `t`-unit beet lot in the auto-created `cwt` structure (`ROOT-STORE-7`). But `assertStateInvariants#assertStorageAssignments` requires exact equality `structure.capacityUnit === lot.unit` (`src/farmbench/engine/state/invariants.ts:410-413`). A real seed-1 beet path reproduced: store returned `OK`, then the next phase tick threw
   `TypeError: inventory lot L-WO-002 unit does not match storage ROOT-STORE-7`.
   Because auto-provisioning always creates `capacityUnit:'cwt'`, **the default sugar-beet storage call is a run-ending trap**; the workaround (pre-build a `t` structure and pass its id) is not hinted anywhere in the success or failure data.
   The symmetric case (a `cwt` potato lot stored in a `t` structure) fails the same way.
2. **Storage never regrades the lot (RC8b).** `advanceStoredCropQuality` changes only `quantity`, `valueCents` and `storageLossPct` (`crop-quality.ts:435-440`); `lot.grade` is untouched, so a heavily decayed lot still settles at its original grade-adjusted price.
3. **Bin-prep/vermin/mixing economics are still grain-only (RC8b).** `BIN_PREP_MULTIPLIER_*`, `binMixingSpoilageShare` and the night market-spoilage pass remain bushel/grain oriented; `store_root_crop` hand-rolls capacity and uses only storability shrink. `manage_storage` handles weight-unit `move` via `rootMoveResult` (with `redirect:['sell_spot','sell_direct']`, `storage.ts:146-209`) but its estimate/dry paths still reject roots (`drying.ts:226`).
4. **Cure days are reported but not enforced as a holding period.** `curingDays`/temperature/humidity are echoed in the result; the simulator's shrink clock starts at `storedDay` regardless of whether the recommended cure window elapsed.

## Exact fixes

- **NEW-1:** in `store_root_crop`, require `activeStructure.capacityUnit === lot.unit` and return `INVALID_ROOT_STRUCTURE`/`ROOT_UNIT_MISMATCH` with `enablingTool:'build_root_storage'` and the required `capacityUnit` when they differ; change `findOrCreateRootStructure` (`storage.ts:86-96`) to create the structure with `capacityUnit: lot.unit`. Optionally relax `invariants.ts:410-413` to accept weight-compatible root units, but the tool-side guard is the minimal safe fix. Add a seed-1 regression test `harvest beet → store_root_crop (no structureId) → advance 1 night` that asserts no throw.
- Derive a decayed grade from cumulative `storageLossPct` in `advanceStoredCropQuality` (e.g. >10% → `US No. 2`, >20% → `sample`) and write it to `lot.grade` so `qualityAdjustedPriceCents` prices the aged lot.
- Either extend bin-prep/spoilage to weight units via the catalog root profile, or keep the current shrink-only model and update `lat.md/crop-operations.md#Hauling and storage` to stop claiming the generic bin economics apply to roots.
- Optionally gate the shrink clock until `curingDays` have elapsed if cure duration is meant to be a real decision.

## Verdict

**Potato storage works; beet storage still crashes.** The two v1 Critical blockers are fixed, but a new cross-unit invariant trap re-breaks exactly the enterprise's second crop on the default path. Fix NEW-1 before any sugar-beet storage strategy is playable.

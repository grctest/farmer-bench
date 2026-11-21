# Stage 3 — Drying

## Intended behavior

An agent should be able to size a dryer batch against throughput and fuel, dry wet grain to safe storage moisture, and pay for the shrink and energy. `lat.md/crop-operations#Crop operations#Hauling and storage` names `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `planDryerBatch`, `dryerBatchFuelGallons`, and `estimateDrying` as the drying economics; `lat.md/crops#Crops and soil#Yield and harvest` says `harvestToInventory` and `moistureDiscountCents` price wet grain.

## What works now

- `manage_storage {action:'dry_batch'}` is a real mutation. It computes a capacity-limited plan with `planDryerBatch` (`src/farmbench/tools/registry/storage.ts:438-454`; `src/farmbench/engine/drying.ts:327-365`), dries with `dryGrainLot` (`drying.ts:218-251`), conserves dry matter via `estimateDrying` (`drying.ts:63-110`), regrades with `grainGradeAfterDrying` (`storage.ts:463-471`), posts an 8c/bu cost to the `storage` ledger account, and debits cash (`storage.ts:485-517`).
- Throughput is enforced. Default capacity is 500 bu/h (`PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `drying.ts:31`) over a 10-hour window (`storage.ts:39-40`). Over-capacity batches are partially dried and return `CAPACITY_EXCEEDED` with `acceptedBu`, `overflowBu`, and a blended moisture (`storage.ts:532-627`).
- Probe (seed 1): lot `L-WO-002` 1,343 bu @35% grade `high moisture` → 1,027 bu @15% grade `US No. 2`, `dryingCostCents: 10,744`, `dryingHours: 2.686`, cash delta −10,744c, capacity 500 bu/h, accepted 1,343 bu. The `estimate` action reported 590.92 gallons of fuel and a crop-specific range from `propane_gal_per_bu_per_moisture_point`.
- Regrade reaches cash: selling the dried lot returned `priceCentsPerUnit: 452`, `effectivePriceCentsPerUnit: 443`, `netRevenueCents: 444,578`, with `dryingFeeStatus: 'not_required'`. Wet grain (>22%) is rejected (stage 6).
- Fallback schemas expose the full argument surface (`src/farmbench/tools/input-schema-fallbacks.json#tools.manage_storage`: `action`, `lotId`, `targetMoisturePct`, `rateCentsPerBu`, `availableHours`, `cropId`, `moisturePct`, `bushels`, `temperatureC`, `structureId`). This closes the older "arguments not visible to native callers" gap.

## What is broken or missing now

1. **Fuel is cosmetic.** `dry_batch` reported `fuelGallons: 537.2` but the farm's diesel lot stayed at exactly 1,000 L before and after (probe). `dryerBatchFuelGallons` (`drying.ts:277-296`) has no live caller; `estimateDrying`'s `fuelGallons` (0.02 gal/bu/point) is a display number. No fuel budget, diesel consumption, or energy ledger posting constrains drying, so the persona's "fuel budget" edge does not exist.
2. **Crop-specific fuel ranges are advisory only.** `manage_storage estimate` returns `cropFuelGallonsRange` from the profile (`storage.ts:875-889`), but `dry_batch` uses the generic `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02` (`storage.ts:116-117`) only in the estimate result; nothing deducts it.
3. **Default target moisture ignores the crop profile.** `dry_batch` defaults `targetMoisturePct` to 15 (`storage.ts:434`), but the catalog safe-storage range is 13-15% for corn and 11-13% for soybeans (`src/farmbench/catalog/data/grain-handling.json`). An agent that omits the argument dries soybeans only to 15%, still above safe storage. The `estimate` action does use the profile min (`storage.ts:803-812`), so the two actions disagree.
4. **Storage capacity blocks a full harvest.** The opening bin `grain_bin_hopper` holds 1,000 bu; the seed-1 harvest was 1,343 bu. `manage_storage {action:'move', lotId, structureId:'grain_bin_hopper'}` returned `UNSAFE_STORAGE` with `capacityShortfallBu: 392` (probe). Without buying bin capital (out of scope for this persona) the agent cannot move the whole wet lot into a bin to start wet-holding clocks.
5. **Caller-set `rateCentsPerBu` is trusted.** `dry_batch` accepts an arbitrary non-negative whole-cents rate (`storage.ts:435`, `drying.ts#assertDryingRate`), so a caller can declare a 0c/bu drying cost. This is a ledger-integrity concern even though the scenario persona has no incentive to exploit it.

## Exact fixes

- In `manage_storage` `dry_batch` (`src/farmbench/tools/registry/storage.ts:422-628`), call `dryerBatchFuelGallons` with the resolved profile rate, then either debit the `diesel` inventory lot or post a `storage`/`cash` ledger pair for fuel. Add a `fuelBudgetCheck` that returns `INSUFFICIENT_FUEL` with `requiredGallons` and `availableLitres` before mutating the lot.
- Default `targetMoisturePct` from `context.catalog.grainHandling.profiles.find(...).safe_storage_moisture_pct.min` once `cropId` is resolvable from the lot's `productId`, falling back to 15; mirror the same resolver in `estimate` and `dry_batch` so they cannot disagree.
- Derive `rateCentsPerBu` from the catalog drying-fee band (`elevator_drying_fee_cents_per_bu_per_point`) for on-farm drying, or mark it as explicitly caller-quoted and cap it by a published ceiling; keep the engine-controlled quote immutable.
- Storage-capacity relief is a product decision (bin capital is out of scope here), but at minimum surface `capacityShortfallBu` and an overflow-haul preview as an `enablingTool` hint rather than a bare `UNSAFE_STORAGE` (stage 5).

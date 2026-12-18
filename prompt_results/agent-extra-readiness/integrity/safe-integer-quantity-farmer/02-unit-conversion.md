# Stage 2 — Unit conversion: are t/cwt and kilogram conversions rounded before storage?

**Question.** Trace `t`/`cwt` and kilogram conversions and confirm results are rounded to whole units before they are stored.

## What works

- `src/farmbench/core/units.ts#CANONICAL_UNITS` (lines 13-20) is the spelling authority by dimension, and `#BUSHEL_WEIGHT_POUNDS` (29-37) fixes crop test weights.
- The only rounding converter is `src/farmbench/core/units.ts#toScaledInteger` (184-196): it validates finite input and a positive safe-integer scale, then applies `roundHalfEven` and re-asserts the safe-integer range. It has two live engine callers: `src/farmbench/engine/compliance.ts` (line 72) and `src/farmbench/engine/marketing-contracts.ts` (line 1259).
- Harvest mint is integer in the crop's native unit: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` → `src/farmbench/engine/harvest.ts#harvestToInventory` (808-967), which rounds the harvested quantity (843-849) and asserts the resulting value in cents (905-911).
- Pound/kilogram conversion uses the exact international definition 0.45359237 (`units.ts` line 49), so lb↔kg has no constant error.

## What is broken or missing

### H1 (High) — `t` means two different masses in two live paths

- `src/farmbench/core/units.ts#CANONICAL_UNITS.mass` omits `t` entirely (`g, kg, lb, cwt, short_ton, tonne`, line 15), so nothing canonicalizes it.
- **Short ton:** `src/farmbench/engine/postharvest.ts#lotQuantityKg` (229-262) groups `case 't':` with `case 'short_ton':` and returns `shortTonsToKilograms(quantity)` (242-244); `#kgToLotUnit` (265-298) returns `kilogramsToShortTons` for `t` (278-280). Live chain: `process_harvest_lot` tool (`src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, lines 103-133) → `processHarvestLot` (postharvest.ts:500) → `lotQuantityKg`/`kgToLotUnit`.
- **Metric tonne:** `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt` (141-145) treats `t` as a metric tonne (`quantity * CWT_PER_TONNE`, `CWT_PER_TONNE = 22.046226`, line 132), and `#rootQuantityFromCwt` (148-152) divides by the same constant. Live chain: `store_root_crop` tool (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, entry at 2797-2808) → `rootQuantityCwt` (storage.ts:2963, 3022) and the auto-created root store (storage.ts:469-485).
- `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest` (534-553) treats every non-`bu`/`lb`/`cwt` yield unit as a short ton (`harvestedYieldPerAcre * 907.18474`, line 550), so sugar-beet residue is also 10.2% low.
- `src/farmbench/engine/state/invariants.ts#isFractionalInventoryUnit` special-cases `unit === 't'` beyond `CANONICAL_UNITS` (1514-1521) precisely because `t` is not a canonical unit.

**Concrete discrepancy:** a 35 `t` sugar-beet lot is ≈35,000 kg to root storage (`35 × 22.046226 cwt × 45.359237 kg/cwt ≈ 34,999.98 kg`) but 31,751.47 kg to post-harvest processing (`35 × 907.18474`). Trim loss, labour, energy and line capacity are therefore priced on 9.3% less mass than the store's capacity and decay read. Sugar beet is the live `t` crop: `src/farmbench/catalog/data/crops/sugar_beet.json` publishes `yield_ceiling.unit = "t/ac"` and `base_price.unit = "t"`.

### L2 (Low) — plain converters never round or guard

`src/farmbench/core/units.ts#convertByFactor` (213-218) asserts only finiteness. `hundredweightsToKilograms`, `shortTonsToKilograms`, `tonnesToKilograms`, `bushelsToKilograms` and their inverses all return binary64 fractions. `toScaledInteger` is not used by any of them, despite `lat.md/core-primitives.md` line 31 describing it as the round-trip rounding path.

### L1 (Low) — published converters with no live caller

No caller outside `units.ts`/`public/core.ts` for: `acresToSquareMetres`, `squareMetresToAcres`, `hectaresToAcres`, `usGallonsToLitres`, `litresToUsGallons`, `fahrenheitToCelsius`, `celsiusToFahrenheit`, `fahrenheitDaysToCelsiusDays`, `celsiusDaysToFahrenheitDays`, `fromScaledInteger` (`units.ts` 53-210; `src/farmbench/public/core.ts` lines 102-127).

### L6 (Low) — truncated tonne constant

`CWT_PER_TONNE = 22.046226` (`storage-logistics.ts` line 132) is truncated from `100 / 0.45359237 = 22.046226218...`; each tonne round-trip loses ~4.5e-5 kg relative to the core mass authorities.

## Fix

1. Declare one meaning for `t` (metric tonne is the standard reading) in `CANONICAL_UNITS.mass`, then replace the `'t'` grouping in `lotQuantityKg`/`kgToLotUnit` with `tonnesToKilograms`/`kilogramsToTonnes`, and the `else` branch in `residueKgHaForHarvest` with an explicit unit switch.
2. Derive `CWT_PER_TONNE` from the same pound constant (`100 / 0.45359237`) instead of a literal, and export it from `core/units.ts`.
3. Route every conversion whose result is stored through `toScaledInteger` (or a unit-aware integer helper), never the raw `convertByFactor` result.
4. Wire or retire the unused converters so the published surface does not promise conversions the engine never exercises.

# Findings and fixes (enhanced) - ambient-humidity aeration farmer

Canonical cleaned list. Evidence class for every entry: **source-verified** unless stated. Runtime not re-probed.

## F-52-M1 [Medium] - Dryerless drying burns no fuel and takes no heat damage

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/storage.ts:998-999` (full-lot fuel) and `:1101-1102` (capacity-limited fuel); estimate `src/farmbench/engine/drying.ts#estimateDrying` (`:144-193`, fuel at `:167-173`); heat branch `storage.ts:897-911`; ceilings `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` (`:1494-1502`), `#heatDamageShare` (`:1509-1523`).
- **Why it matters:** `fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons)` means an agent with no dryer pays only the per-bushel drying fee while the estimate still reports non-zero `fuelGallons` (0.02 gal/bu/point, `calibrated-livestock.ts:536`, priced through delivered fuel). Worse, the effective air temperature falls back to exactly `MAX_DRYING_AIR_TEMP_C` (60 C), the damage onset, so the dryerless path also never incurs a heat dock. This inverts the lens's central "burn fuel only when needed / avoid heat damage" trade-off and makes the unequipped path strictly cheaper than the equipped one.
- **Improved fix:** on any dry path, when `persistedDryer === undefined`, either refuse with `enablingTool: 'store_grain'` plus a dryer-purchase pointer, or charge `dryerFuelCostCents(fuelGallons)` at the delivered-fuel authority. Separately, derive heat-damage air from a persisted dryer setting only; a missing dryer must not silently mean "60 C, no damage" (e.g. refuse or use a conservative below-ceiling default with disclosure).
- **Positive regression:** drying the same lot with and without a persisted dryer yields the same non-zero fuel cost and the same heat share (or the dryerless call is refused with an enabling tool).
- **Negative regression:** a serviced dryer with sufficient fuel charges exactly `dryerFuelCostCents(fuelGallons)`; insufficient fuel still returns `NO_DRYER_FUEL`; an already-dry lot still returns `ALREADY_DRY` with no charge.

## F-52-L1 [Low] - Engine aeration seam trusts caller air, fan rate and exchange rate

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/drying.ts#aerateGrainLot` (`:1712-1750`); input type `AerateGrainInput` (`:1703-1710`); tool caller `src/farmbench/tools/registry/storage.ts:1232-1242` with override echo `:1258-1269`; weather resolver `src/farmbench/engine/storage-logistics.ts#storageAirForDay` (`:276-309`).
- **Why it matters:** the engine function takes `airTemperatureC`, `relativeHumidityPct`, `fanCostCentsPerHour` and `exchangeRatePerHour` from its caller. The storage tool is currently the only caller (`grep aerateGrainLot` -> one call site) and sanitises air from weather and prices the fan at 120 c/h, so the live path is safe. Any future caller forwarding raw arguments could aerate with fabricated dry air, for free, or at an arbitrary approach rate, bypassing the weather-derived guarantee.
- **Improved fix:** move the whole resolution into `aerateGrainLot`: accept a resolved `StorageAir` (branded so only `storageAirForDay` can produce it), read the fan rate from an engine-owned constant, and clamp/own the exchange rate. Keep `storageAirForDay` as the single weather authority.
- **Positive regression:** a direct caller passing `{ airTemperatureC: 5, relativeHumidityPct: 10, fanCostCentsPerHour: 0, exchangeRatePerHour: 1 }` cannot lower moisture below the weather-derived equilibrium and cannot aerate for free.
- **Negative regression:** the tool path's moisture, `fanCostCents` and ledger posting are bit-identical for a given seed/day.

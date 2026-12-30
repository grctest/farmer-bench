# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage verdict:** Partially functional. Hay has a real condition-dependent spoilage clock, a
combustion nightly roll on the forage seam and a spice→price chain; but the graded `alfalfa` lot
escapes the 22% wet-bale hard gate (F-04) and its barn-fire pass (F-04), while `binMixingSpoilageShare`
is grain-bin only.

## Public tools and schema

| Tool | Action | Notes |
|---|---|---|
| `manage_forage` | `schedule bale_forage`, `status`, `test` | barn/field/bag/bunker storage |
| `sell_forage` | `sell_forage` | sale gate + spoilage share |
| `manage_storage` | `store_grain`, `aerate`, `set_drying_temp` | grain/oilseed focus; hay bypass |

## Closed loop trace

| Element | Symbol | Evidence |
|---|---|---|
| Storage bands | `FORAGE_STORAGE`: barn 0.5%/month, field 4%, bag 1.5%, bunker 2.5% (`forage-constants.ts`) | source-verified |
| Capacity gate | `FORAGE_STORAGE_CAPACITY_KG` 60k/25k/35k/80k kg (`forage.ts:1140`) | source-verified |
| Night spoilage | `advanceForageNight` deducts `monthlyLossPct × moistureMultiplier(1.6 above 22%) / 30` per day, posts `losses`/`inventory` ledger | source-verified |
| Combustion | forage seam: `combustionRiskPct` from windrow moisture above safe band (18) to 22; nightly roll and balanced loss (`FORAGE_COMBUSTION_MAX_LOSS_SHARE`) | source-verified |
| Sale block | `forageLotSaleBlockReason`: `WET_BALING_COMBUSTION_RISK` when `moisture >= 22` or fired silo heating | source-verified |
| Graded lot aging | `advanceStoredCropQuality` forage branch: compound monthly loss, regrade to `US No. 2` at >5% and `sample` at >12% (`crop-quality.ts:1445`) | source-verified |
| Double-shrink guard | forage bale lot's inventory `storageQuality.nightlySpoilageOwned = true`, so Night does not shrink twice | source-verified |
| Spoilage to price | `advanceStoredCropQuality` reduces `valueCents`/`quantity`; `sell_forage` multiplies `marketPrice` by `(1 - min(0.95, storageLossPct))` | source-verified |
| Grain-only helpers | `safeStorageMoisture`, `mycotoxinRiskIndex`, `binMixingSpoilageShare` apply to grain/oilseed lots only | source-verified |
| Hay heating | `haySiloHeatingRisk` reuses `siloHeatingRisk(moisture, 25, holdingHours)` | source-verified |
| Barn combustion alert | `infrastructure-assets.ts` barn pass filters `productId === 'hay'` only — graded `alfalfa` lot excluded (F-04) | source-verified |

## Persistence and invariants

Forage lots persist on `state.extendedSystems.forage.lots`; the ordinary hay inventory row
mirrors quantity to `state.inventory` (sold synchronously by `sellSpotLot`). `assertForageState`
runs inside `assertStateInvariants`; `advanceStoredCropQuality` drops zero-quantity lots.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Hay moisture clock (not grain-bin only) | pass | source-verified |
| `advanceStoredCropQuality` regrades degraded forage | pass | source-verified |
| 14–16% / 15–18% safe storage band | pass | source-verified |
| 22%+ wet bale hard rejection | pass on forage seam, **fail on graded lot (F-04)** | source-verified |
| `safeStorageMoisture`, `mycotoxinRiskIndex` relevant only | pass (grain only) | source-verified |
| `siloHeatingRisk` applied to hay | pass (`haySiloHeatingRisk`) | source-verified |
| `binMixingSpoilageShare` genuinely relevant | no — grain-bin only (recorded) | source-verified |
| Spoilage flows into `settledLotPriceCents` | pass | source-verified |
| Barn fire pass covers graded hay lot | **fail (F-04)** | source-verified |

## Notes

- `FORAGE_COMBUSTION_MAX_LOSS_SHARE` caps a single-night fire loss at 20%.
- `manage_forage` `status` lists `daysToBaleWindow` / `rainRiskDays` for the curing window
  rather than a moisture-only number.

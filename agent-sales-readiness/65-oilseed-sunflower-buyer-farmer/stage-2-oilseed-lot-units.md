# Stage 2 — Oilseed lot units

The harvest path must convert biological yield into pounds and bushels via `oilseedLbPerBushel`, and the lot must retain a pounds-denominated value. This stage works in current source.

## What works

- `oilseedLbPerBushel('sunflower')` (`crop-quality.ts:1589-1598`) resolves the catalogue oilseed profile and returns the band midpoint 30 lb/bu; `isOilseedWeightLot` (`:1601-1606`) recognizes a `unit === 'lb'` oilseed lot.
- `applyCropWorkOrderCompletion` converts biological yield to expected bushels for bin-capacity checks: `yieldUnit === 'bu' ? yield : oilseedBushelWeight === undefined ? null : (yield × acres)/oilseedBushelWeight` (`crop-completion.ts:1292-1298`).
- Combine dockage is priced per bushel from the per-pound catalog price — `round(25¢ × 30 lb/bu) = 750¢/bu` (`crop-completion.ts:1640-1645`) — then converted back to the lot unit with `dockageCentsPerBu / oilseedLbPerBu` (`:1652-1657`). This matches `RMA_CROP_PROFILES.sunflower` (`calibrated-finance.ts:174-191`).
- `harvestToInventory` is called with `unit: stand.yieldUnit` (lb) and `basePriceCentsPerUnit: crop.base_price.amount_cents` (25¢), stamping `valueCentsPerUnit: max(0, round(25 × settledValueFactor) - dockageCentsPerUnit)` (`crop-completion.ts:1964-2010`).

## What is broken or missing for an AI agent

- `BUSHEL_WEIGHT_POUNDS` (`core/units.ts:28-36`) has no sunflower key, so bushel math outside the oilseed helper (e.g. generic storage/logistics) has no canonical 30 lb/bu authority.
- The lot's `unit` comes from `stand.yieldUnit`, which is derived from `crop.yield_ceiling.unit.split('/')[0]` (`crop-completion.ts:1013-1014`); a catalogue edit to `bu/ac` would silently convert the lot to bushels while `base_price.unit` stays `lb`, creating a unit mismatch with no guard.
- `valueCentsPerUnit` is derived at harvest and stored; there is no later re-derivation from a ¢/lb buyer quote, so the lot value can drift from market conditions (F-04).
- `oilseedLbPerBushel` depends on `grainHandlingCatalog` being loaded; in a fallback/no-catalog path it returns `undefined` and the dockage conversion falls back to the per-pound literal (`crop-completion.ts:1642-1644`), losing the 30 lb/bu basis.

## How to fix

1. Add `sunflower: 30` to `BUSHEL_WEIGHT_POUNDS` (`core/units.ts:28-36`) or assert the catalog band as the single authority in `oilseedLbPerBushel` (`crop-quality.ts:1589-1598`).
2. Add an invariant at `crop-completion.ts:2006-2010` that the lot unit equals `crop.base_price.unit` for price-denominated crops.
3. Re-derive the lot's per-unit value from the buyer quote at sale rather than relying only on the harvest stamp.

## Evidence

- `src/farmbench/engine/crop-quality.ts:1589-1606`; `engine/crop-completion.ts:1013-1014,1292-1298,1591,1640-1657,1964-2010`; `engine/calibrated-finance.ts:174-191`; `core/units.ts:28-36`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then inspect the harvested `sunflower` lot's `unit`, `valueCentsPerUnit` and `harvestReport`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `unit: 'lb'`, per-unit value ≈25¢ minus dockage. [[lat.md/core-primitives#Units]]

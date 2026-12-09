# Findings and fixes

## F-52-M1 — Drying fuel is free when no persisted dryer exists

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/storage.ts:998-999` (dry path); calculator
  `src/farmbench/engine/drying.ts#dryerBatchFuelGallons` (`:651-670`)
- Why: `fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons)`. The
  estimate still reports non-zero `fuelGallons` (`drying.ts:167-173`), so an agent with no dryer dries
  for free. That removes the central "burn fuel only when needed" trade-off this lens audits, and makes
  the no-dryer path cheaper than the equipped path.
- Exact fix: when `persistedDryer` is undefined, either refuse the drying action with
  `enablingTool: 'store_grain'` / a dryer-purchase pointer, or charge
  `dryerFuelCostCents(fuelGallons)` at the catalog fuel price so fuel is never free.
- Positive regression: drying the same lot with and without a persisted dryer yields the same
  non-zero fuel cost (or the no-dryer call is refused).
- Negative regression: a dryer with sufficient fuel still charges exactly `dryerFuelCostCents` and a
  dryer with insufficient fuel still returns `NO_DRYER_FUEL`.
- Re-verified: `src/farmbench/tools/registry/storage.ts:998-999` (full path) and
  `src/farmbench/tools/registry/storage.ts:1101-1102` (capacity-limited path) (source-verified). The
  same free-fuel expression is duplicated in both branches, so the fix must cover both.
- Fix assessment: **Valid as written**. Charging `dryerFuelCostCents(fuelGallons)` is the
  lower-regression option: refusing the action would change behaviour for every farm without a
  persisted dryer, while `dryerIsServiced(undefined)` deliberately returns `true`
  (`storage.ts:395-401`). `dryerFuelCostCents` prices via the shared `fuelDeliveryCostCents`
  authority (`storage.ts:386-392`), so no second fuel price is introduced. If the refuse option is
  chosen instead, use the dryer-purchase enabling tool, not `store_grain`.

## F-52-L1 — Engine aeration seam trusts caller-supplied air

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/drying.ts#aerateGrainLot` (`:1712-1719`)
- Why: the engine function takes `airTemperatureC` and `relativeHumidityPct` from its caller. Today the
  only tool caller sanitizes them from weather and ignores tool overrides
  (`src/farmbench/tools/registry/storage.ts:1232-1242`, `src/farmbench/engine/storage-logistics.ts:276-309`),
  so the live path is safe. But any future caller that forwards raw arguments would bypass the
  weather-derived guarantee and could aerate with fabricated dry air.
- Exact fix: move the weather resolution into `aerateGrainLot` (accept a day/seed or a resolved
  `StorageAir`), or make the air parameter a branded `StorageAir` type that only
  `storageAirForDay` can produce.
- Positive regression: a caller passing `{ airTemperatureC: 5, relativeHumidityPct: 10 }` directly
  cannot lower moisture below the weather-derived equilibrium.
- Negative regression: the tool path's moisture result is unchanged for a given seed/day.
- Re-verified: `src/farmbench/engine/drying.ts:1703-1710` (caller-supplied interface),
  `:1751` (`input.relativeHumidityPct ?? 50` neutral default), `src/farmbench/tools/registry/storage.ts:1232-1242`
  (the only caller sanitizes from weather), `src/farmbench/engine/storage-logistics.ts:276-309`
  (weather-only resolution) (source-verified).
- Fix assessment: **Needs improvement**. The branded `StorageAir` alternative is the sound one.
  Moving weather resolution into `aerateGrainLot` is not: the engine function receives only
  `(state, input, clock)` and has no seed/weather, and `storageAirForDay` has three other consumers
  (`storage.ts:719`, `storage.ts:1232`, `infrastructure.ts:483`), so changing its contract would
  ripple outside this report's area. Restrict the change to a branded return type from
  `storageAirForDay` consumed by `AerateGrainInput`.

## New findings (enhancement pass)

## NEW-01 [Medium] Dry-bean 35 C drying ceiling is dead on the live `manage_storage` path

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/storage.ts:898-911` (dry plan and heat share);
  `src/farmbench/engine/drying.ts:752-805` (unused bean-aware plan branch),
  `:516-597` (unreachable `dryGrainLot` bean seam), `:1482-1486` (`maxDryingAirTempCForCrop`).
- Why: the storage dry path calls `planDryerBatch(lot.quantity, moisturePct, targetMoisturePct,
  dryer, availableHours)` with no options, then computes heat with `dryingHeatShare` →
  `heatDamageShare`, whose onset is the generic 60 C (`infrastructure.ts:99-109`,
  `drying.ts:1517-1522`). No caller anywhere passes the `{ dryingTempC, cropId }` options
  (`automation-effects.ts:467`, `infrastructure-assets.ts:2442` also pass none), and
  `dryGrainLot` is only called without `dryingTempC` (`storage.ts:950`, `:1076`), so
  `cropHeatDamageShare` and `maxDryingAirTempCForCrop('dry_bean') = 35` never run on the live path.
  The tool even reports `maxDryingAirTempC: 60` for bean lots (`storage.ts:1059`, `:1212`). A
  dry-bean lot dried at 40-60 C therefore takes zero heat damage even though the engine's own
  published bean ceiling is 35 C, and the stage-5 claim that beans use the 35 C ceiling is not true
  through the tool.
- Exact fix: pass `{ dryingTempC, cropId: lot.productId }` into `planDryerBatch` and use
  `plan.heatDamageShare` / `plan.maxDryingAirTempC` (or `cropHeatDamageShare`) for the tool's heat
  share and reported ceiling; either pass `dryingTempC` into `dryGrainLot` or delete its unreachable
  bean seam so there is one authority.
- Positive regression: drying a wet dry-bean lot at 40 C yields a positive `heatDamageShare` and
  grade `heat_damaged`; at 30 C it yields zero.
- Negative regression: corn at 60 C keeps its current heat share (zero), and at 65 C keeps the same
  generic share as today.

## NEW-02 [Low] Capacity-limited heat path values pre-shrink bushels

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/storage.ts:1142-1164`.
- Why: in the `CAPACITY_EXCEEDED` branch the merged lot quantity is
  `partial.lot.quantity + overflowBu` (dried accepted bushels + wet overflow), but when
  `heatShare > 0` the value is `unitPrice * (overflowBu + plan.acceptedBu * (1 - heatShare))`,
  using the pre-shrink `plan.acceptedBu`. The non-heat branch correctly uses `mergedQuantity`.
  The lot is therefore over-valued by `unitPrice * (acceptedBu - partial.lot.quantity) * (1 - heatShare)`
  after every partial hot dry (e.g. 1000 bu 20%→15%: ~941 dried bu are credited as 1000).
- Exact fix: use `partial.lot.quantity` instead of `plan.acceptedBu` in the heat expression, i.e.
  `unitPrice * (overflowBu + partial.lot.quantity * (1 - heatShare))`.
- Positive regression: a partial hot dry of 1000 bu at 20% to 15% leaves book value consistent with
  the merged quantity and moisture (no shrink credit).
- Negative regression: the non-heat partial path (`heatShare === 0`) is unchanged.

## Enhancement pass summary

| Disposition | Findings |
|---|---|
| Confirmed | F-52-M1 (also at `storage.ts:1101-1102`), F-52-L1 |
| Corrected | none |
| Invalidated | none |
| New | NEW-01 (Medium), NEW-02 (Low) |

All four are source-verified; runtime was not re-probed. The original verdict stands: the
humidity→equilibrium→moisture→fan-cost→grade chain is live, while drying fuel pricing and the
bean heat ceiling are incomplete.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DRY-FUEL` - Drying fuel charged when no persisted dryer. Source: `engine/drying.ts; tools/registry/storage.ts`. Test: `tests/unit/engine/enh-drying-fuel.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-52-M1 | Medium | FIXED FIX-DRY-FUEL | `tools/registry/storage.ts:989,1091` now charge `dryerFuelCostCents(fuelGallons)` with no persisted-dryer branch; `tests/unit/engine/enh-drying-fuel.test.ts` covers the no-dryer and capacity-limited paths. |
| F-52-L1 | Low | OPEN | `StorageAir` is still an unbranded interface (`engine/storage-logistics.ts:115-120`) and `AerateGrainInput` still accepts raw air numbers (`engine/drying.ts:1722-1729`); no register fix covers it. |
| NEW-01 | Medium | OPEN | `manage_storage` still calls `planDryerBatch` without `{dryingTempC, cropId}` (`tools/registry/storage.ts:889-895`), so `maxDryingAirTempCForCrop('dry_bean') = 35` (`engine/drying.ts:794-810`) never runs on the live path. |
| NEW-02 | Low | OPEN | The capacity-limited heat branch still values with pre-shrink `plan.acceptedBu` (`tools/registry/storage.ts:1146-1152`) while the merged quantity uses `partial.lot.quantity` (`:1131`). |
<!-- closure-pass:end -->

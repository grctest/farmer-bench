# Findings and fixes — Row-crop tractor (150 hp) (`row_crop_tractor_150`)

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical, **R** runtime-probed (none).

## F-EQ-01 [Low] `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`

- **Evidence (S):** The prompt/design map cites `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`, but that file exports only `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`. The live function is `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152`, consumed by `tools/registry/machinery-logistics.ts:519`, `tools/registry/inputs.ts:954`, `engine/observe.ts:214`.
- **Fix:** Update the citation to `engine/machinery.ts#dieselQuoteCentsPerL` (or re-export from `fuel-pricing.ts` with one implementation).
- **Positive regression:** Symbol lookup on the first cited file resolves and `refuel` quotes a state-derived price.
- **Negative regression:** No second price implementation; a stale citation no longer points at a file without the symbol.

## F-EQ-03 [Low, partially resolved] Catalog travel-speed rating reaches switch-trip math only

- **Evidence (S):** `catalog/data/equipment.json` publishes `working_speed_kph:30` for `row_crop_tractor_150`; `engine/machinery.ts#travelSpeedKphFor:663` is called from `tools/registry/machinery-configure.ts:241` and `tools/registry-work-order-activation.ts:1455` for switch travel. Current `tools/registry-work-orders.ts:734-747` now derives field-plan speed from implement/header catalog rows with a `PUBLISHED_WORK_SPEED_KMH = 6` fallback (`:277`); the tractor's own 30 kph still affects switch travel only, which is expected for implement-governed field speed.
- **Fix:** Document the split (power-unit speed = switches; implement speed = field work), or derive the power-unit speed at the planning site if it should influence field plans.
- **Positive regression:** A catalog implement plan shows its catalog speed; switch travel shows 30 kph.
- **Negative regression:** A caller `speedKmh` cannot override a resolved catalog row; fallback stays crash-free.

## Resolved since prior packs

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now states `applyMachineOdometer` runs in the unconditional night pass in every ruleset and `recordMachineDistanceKm` is realism-only; matches `engine/machinery-system.ts:520-529`.
- Caller-controlled prices, double NAV on repair, unwired lay-up, missing auction fees: re-derived and absent. `CHANGELOG.md:3-13` is committed-artifact evidence of remediation; present state is source-verified here.

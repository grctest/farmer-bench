# Findings and fixes — Combine (used class 7) (`combine_class7`)

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical, **R** runtime-probed (none).

## F-EQ-01 [Low] `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`

- **Evidence (S):** Prompt/design map cites `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`; that file exports only `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`. Live function: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152`, used by `tools/registry/machinery-logistics.ts:519`, `tools/registry/inputs.ts:954`, `engine/observe.ts:214`.
- **Fix:** Correct the citation to `engine/machinery.ts#dieselQuoteCentsPerL` (or re-export with one implementation).
- **Positive regression:** Symbol lookup resolves on the first cited file and `refuel` quotes a state-derived price.
- **Negative regression:** No second price implementation and no stale citation.

## F-EQ-03 [Low, partially resolved] Catalog travel-speed rating reaches switch-trip math only

- **Evidence (S):** `catalog/data/equipment.json` publishes a combine catalog row; `engine/machinery.ts#travelSpeedKphFor:663` is called from `tools/registry/machinery-configure.ts:241` and `registry-work-order-activation.ts:1455` for switch travel. Current `tools/registry-work-orders.ts:705-747` derives harvest field-plan speed from the header row with an 8 kph ceiling from `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph`; the combine's own rating governs switch travel only.
- **Fix:** Document the switch-vs-field speed split, or derive power-unit speed at the planning site if field plans should use it.
- **Positive regression:** A header plan shows its catalog width/speed and an 8 kph ceiling; switch travel shows the combine's catalog rating.
- **Negative regression:** A caller `speedKmh` cannot override a resolved header row; fallback is crash-free.

## Resolved since prior packs

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now states `applyMachineOdometer` runs in the unconditional night pass in every ruleset and `recordMachineDistanceKm` is realism-only; matches `engine/machinery-system.ts:520-529`.
- Prior claims that rotor loss/cracked grain/header mismatch were notices-only were re-checked and absent: `engine/machinery.ts:1353-1419` and `engine/machinery-system.ts#applyCombineLoss:1205` reach graded bushels. `CHANGELOG.md:3-13` is committed-artifact only.

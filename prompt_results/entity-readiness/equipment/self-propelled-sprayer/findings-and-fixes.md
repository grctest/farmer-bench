# Findings and fixes — Self-propelled sprayer (`sprayer_self_propelled`)

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior pack).

## F-EQ-01 [Low] `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`

**Status:** open

**Evidence (source-verified):** Prompt/design map cites `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`; that file exports only `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`. Live function: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152`, used by `tools/registry/machinery-logistics.ts:519`, `tools/registry/inputs.ts:954`, `engine/observe.ts:229`. Documentation-only drift.

**Exact fix:** Correct the citation to `engine/machinery.ts#dieselQuoteCentsPerL` (or re-export with one implementation).

**Positive regression scenario:** Symbol lookup resolves on the first cited file and `refuel` quotes a state-derived price.

**Negative regression scenario:** No second implementation and no stale citation.

## F-EQ-03 [Low, partially resolved] Catalog travel-speed rating reaches switch-trip math only

**Status:** open (partially resolved)

**Evidence (source-verified):** The sprayer catalog row (`catalog/data/equipment.json:169`) has no `working_speed_kph` (null at :177); `engine/machinery.ts#travelSpeedKphFor:663` is called from `tools/registry/machinery-configure.ts:241` and `registry-work-order-activation.ts:1468` for switch travel. Current `tools/registry-work-orders.ts:734-747` derives field-plan speed from implement/header catalog rows with a 6 kph fallback (`:277`); the power-unit rating governs switch travel only.

**Exact fix:** Document the power-unit-speed vs implement-speed split, or derive power-unit speed at the planning site if field plans should use it.

**Positive regression scenario:** A catalog implement plan shows its catalog speed; switch travel shows the sprayer's rating.

**Negative regression scenario:** A caller `speedKmh` cannot override a resolved catalog row; fallback is crash-free.

## Resolved since the prior pack (no longer a finding)

- **F-EQ-02 RESOLVED (source-verified):** `lat.md/machinery-labor.md:61` now states `applyMachineOdometer` runs in the unconditional night pass in every ruleset and `recordMachineDistanceKm` is realism-only; matches `engine/machinery-system.ts:525,1501`.
- **Prior claims that sprayer over-application/overlap were a dead notice: RESOLVED.** `engine/machinery-system.ts#applyCalibrationConsequences:972` posts crop_protection waste and the `SPRAYER_UNCALIBRATED` notice (`:1058`) from calibration-overdue state (`calibration.ts:302,338,357`). Caller-price, double-NAV and unwired-lay-up claims re-checked and absent. `CHANGELOG.md:3-13` is committed-artifact only.

## Finding count

Open: **2** (both Low). Resolved/now-fixed: **5**. No Critical/High/Medium finding reproduces on current source.

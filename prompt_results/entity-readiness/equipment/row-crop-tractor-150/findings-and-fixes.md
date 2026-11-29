# Findings and fixes — Row-crop tractor (150 hp) (`row_crop_tractor_150`)

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior pack).

## F-EQ-01 [Low] `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`

**Status:** open

**Evidence (source-verified):** The prompt/design map cites `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`; that file exports only `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`. The live function is `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152`, consumed by `tools/registry/machinery-logistics.ts:519`, `tools/registry/inputs.ts:954`, `engine/observe.ts:229`. Documentation-only drift.

**Exact fix:** Correct the citation to `engine/machinery.ts#dieselQuoteCentsPerL` (or re-export from `fuel-pricing.ts` with one implementation).

**Positive regression scenario:** Symbol lookup resolves on the first cited file and `refuel` quotes a state-derived price.

**Negative regression scenario:** No second price implementation; no stale citation to a file without the symbol.

## F-EQ-03 [Low, partially resolved] Catalog travel-speed rating reaches switch-trip math only

**Status:** open (partially resolved)

**Evidence (source-verified):** `catalog/data/equipment.json:40` publishes `working_speed_kph: 30` for `row_crop_tractor_150`; `engine/machinery.ts#travelSpeedKphFor:663` is called from `tools/registry/machinery-configure.ts:241` and `tools/registry-work-order-activation.ts:1468` for switch travel. Current `tools/registry-work-orders.ts:734-747` derives field-plan speed from implement/header catalog rows with a `PUBLISHED_WORK_SPEED_KMH = 6` fallback (`:277`); the tractor's own 30 kph governs switch travel only, expected for implement-governed field speed.

**Exact fix:** Document the power-unit-speed vs implement-speed split, or derive power-unit speed at the planning site if field plans should use it.

**Positive regression scenario:** A catalog implement plan shows its catalog speed; switch travel shows 30 kph.

**Negative regression scenario:** A caller `speedKmh` cannot override a resolved catalog row; fallback is crash-free.

## Resolved since the prior pack (no longer a finding)

- **F-EQ-02 RESOLVED (source-verified):** `lat.md/machinery-labor.md:61` now states `applyMachineOdometer` runs in the unconditional night pass in every ruleset and `recordMachineDistanceKm` is realism-only; matches `engine/machinery-system.ts:525,1501`.
- **Caller-controlled prices / double NAV on repair / unwired lay-up / missing auction fees: RESOLVED.** Prices derive from catalog/state (`machinery.ts:1152`); repair uses a stable full-condition basis (`machinery.ts:400,477,912`); lay-up posts 8,500¢ (`machinery-system.ts:1496`); auction fees engine-derived (`machinery.ts:1427,1429,1435`). `CHANGELOG.md:3-13` is committed-artifact only.

## Finding count

Open: **2** (both Low). Resolved/now-fixed: **5**. No Critical/High/Medium finding reproduces on current source.

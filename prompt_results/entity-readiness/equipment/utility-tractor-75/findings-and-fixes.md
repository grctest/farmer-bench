# Findings and fixes — Utility tractor (75 hp) (`utility_tractor_75`)

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical, **R** runtime-probed (none).

## F-EQ-01 [Low] `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`

- **Evidence (S):** The prompt/design map cites `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`; no such export exists there (that file holds `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`). The live function is `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152`, consumed by `tools/registry/machinery-logistics.ts:519`, `tools/registry/inputs.ts:954` and `engine/observe.ts:214`.
- **Fix:** Update the design-doc/prompt citation to `engine/machinery.ts#dieselQuoteCentsPerL` (or re-export from `fuel-pricing.ts` while keeping one implementation).
- **Positive regression:** A symbol lookup on the first cited file resolves; `refuel` still quotes a state-derived price.
- **Negative regression:** A stale citation no longer points at a file without the symbol; no second price implementation appears.

## F-EQ-03 [Low, partially resolved] Catalog travel-speed rating reaches switch-trip math only

- **Evidence (S):** `catalog/data/equipment.json` publishes `working_speed_kph:30` for `utility_tractor_75`; `engine/machinery.ts#travelSpeedKphFor:663` is called from `tools/registry/machinery-configure.ts:241` and `tools/registry-work-order-activation.ts:1455` for attach/header switch travel. Current `tools/registry-work-orders.ts:734-747` now resolves field-work speed from the implement/header catalog row (`implementRow?.working_speed_kph`, header speed with an 8 kph ceiling), falling back to `PUBLISHED_WORK_SPEED_KMH = 6` (`:277`) when no catalog row resolves. The tractor's own 30 kph still does not drive field-work planning — which is expected, since field speed is implement-governed.
- **Fix:** If the tractor rating should influence field plans, derive the power-unit speed via `travelSpeedKphFor` at the planning site and echo ignored caller `speedKmh`; otherwise document that switch travel is power-unit-speed and field work is implement-speed.
- **Positive regression:** A plan with a catalog implement shows its catalog speed; switch travel shows the tractor's 30 kph.
- **Negative regression:** A caller `speedKmh` label cannot override a resolved catalog row; removing the row falls back to 6 kph without a crash.

## Resolved since prior packs (no longer a finding)

- **F-EQ-02 (doc claim `applyMachineOdometer` is realism-v1-only):** current `lat.md/machinery-labor.md:61` states the opposite and matches `engine/machinery-system.ts:520-529`; the prior finding is **fixed**.
- **Caller-controlled prices / double NAV on repair / unwired lay-up / missing auction fee:** re-derived from current source; not present. `CHANGELOG.md:3-13` (committed-artifact) records the remediation passes, but the present state is source-verified here.

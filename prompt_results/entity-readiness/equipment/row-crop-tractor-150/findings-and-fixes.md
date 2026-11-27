# Findings and fixes — Row-crop tractor (150 hp) (`row_crop_tractor_150`)

All findings below are **source-verified** against the current `src/` tree. Fixes are proposals only; no source, test, catalog, config or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical (prior packs), **R** runtime-probed (none).

## F-EQ-01 [Low] `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`

- **Evidence (S):** The prompts and design map cite `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`; no such export exists there (file contains only `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`). The live function is `engine/machinery.ts#dieselQuoteCentsPerL:1152`, consumed by `machinery-logistics.ts:519`, `inputs.ts:954` and `observe.ts:204`.
- **Fix:** Update the design-doc citation to `engine/machinery.ts#dieselQuoteCentsPerL` (or re-export the function from `fuel-pricing.ts` while keeping one implementation) and refresh the prompt symbol list.
- **Positive regression:** A symbol lookup for `dieselQuoteCentsPerL` resolves on the first cited file and `refuel` still quotes a state-derived price.
- **Negative regression:** A stale citation no longer points at a file without the symbol; no second price implementation is introduced.

## F-EQ-02 [Low] `lat.md/machinery-labor.md` stale claim that `applyMachineOdometer` is `realism_v1`-only

- **Evidence (S):** `lat.md/machinery-labor.md:61` says "`applyMachineOdometer` remains `realism_v1`-only". Current `engine/machinery-system.ts#createMachinerySystem:217` calls `applyMachineOdometer` (`:1460`) inside the unconditional `if (clock.phase === "night")` block (`:521-524`) with no ruleset check; the realism-only helper is `engine/machinery.ts#recordMachineDistanceKm`.
- **Fix:** Correct the doc sentence to distinguish `applyMachineOdometer` (all rulesets) from `recordMachineDistanceKm` (realism_v1 only); do not change runtime behavior without a comparability review.
- **Positive regression:** The design map and source agree on which odometer writer runs in `standard`.
- **Negative regression:** A reader cannot infer a 500 km service trigger is unreachable in `standard` when it is in fact live.

## F-EQ-03 [Medium] Catalog travel-speed rating only reaches switch-trip math; work-plan default stays 6 kph

- **Evidence (S):** `catalog/data/equipment.json` publishes `working_speed_kph` for this machine; `engine/machinery.ts#travelSpeedKphFor:663` is called from `tools/registry/machinery-configure.ts:241` and `tools/registry-work-order-activation.ts:1455` for switch travel. But `tools/registry-work-orders.ts#PUBLISHED_WORK_SPEED_KMH:277` and `numberArg(input, "speedKmh", 6)` (`:686`) still default field-work plans to 6 kph, and `tools/registry/scheduler.ts:764` uses `speedKmh: 6` as a fallback.
- **Fix:** Resolve the plan default from the catalog via `travelSpeedKphFor(machine.equipmentId, {machines})` at the work-order planning site, keeping 6 kph only as an explicitly documented last-resort fallback and echoing ignored caller `speedKmh`.
- **Positive regression:** A tractor with a published 30 kph rating produces a faster catalog-derived travel-time plan than one with a lower rating.
- **Negative regression:** A `speedKmh` caller label cannot override the catalog-derived default; removing the catalog row falls back without a crash.

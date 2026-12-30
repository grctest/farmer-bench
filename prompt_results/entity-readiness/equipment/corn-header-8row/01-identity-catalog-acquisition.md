# 01 — Identity, catalog and acquisition

## Scope

Catalog ID `corn_header_8row`, display name "Corn header (8-row)", a
combine-mounted 6.1 m harvest header scoped to corn, corn_early, sorghum and
sunflower. New 2,200,000¢ / used 1,155,000¢ / lease 49,500¢ per month, 7-day
lead, opening condition 60 and 700,000¢ resale, one cash debit and a uniquely
identified header in inventory.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Unique catalog entry | catalog load | `src/farmbench/catalog/data/equipment.json` (`corn_header_8row`), `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified | Pass — one row; duplicate-ID guard throws |
| Header shape | catalog validation | `src/farmbench/catalog/equipment.ts#validateMachine` | source-verified | Pass — `kind: header`, `mount: combine`, non-empty crop_scope |
| Distinct price tiers | catalog | `equipment.json` | source-verified | Pass — `purchase_price_cents: 2200000`, `used_price_cents: 1155000`, `lease_cents_per_month: 49500` are three separate fields, not aliases |
| 7-day lead | `buy_machine` / `lease_machine` | `src/farmbench/tools/registry/machinery.ts#buy_machine` lines ~980–1005 (lead time + `LEAD_TIME_EXCEEDS_HORIZON`), `lease_machine` line ~1888 | source-verified | Pass — new/lease queue 7 days with `availableYearIndex`/`availableDay`; used delivers same tick (`leadTimeDays = 0`) |
| Delivery notice | Night pass | `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` | source-verified | Pass — once-keyed `MACHINE_DELIVERED` notice when `machineAvailableOrdinal === today` |
| Crop scope exact | catalog | `equipment.json` `crop_scope` | source-verified | Pass — `["corn","corn_early","sorghum","sunflower"]`; no soybean/small grain |
| `corn_early` does not widen scope | `headerCoversCrop` | `src/farmbench/engine/machinery.ts#headerCoversCrop` | source-verified | Pass — exact `scope.includes(cropId)`; `corn_early` is only a crop alias, never a header wildcard |
| Opening condition 60 / 700,000¢ | scenario build | `src/farmbench/engine/scenario.ts#buildStartingState` (starting_fleet → `withRecomputedResale`) | source-verified; committed-artifact `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts` F-01 | Pass — persisted `condition: 60`, `resaleValueCents: 700000`; `fullConditionValueCents = round(700000*100/60)` |
| Cash debited once + unique ID | `buy_machine` | `src/farmbench/tools/registry/machinery.ts#buy_machine` (`applyEffects` equipment/cash, `buyMachine`, `nextMachineId`, order marker) | source-verified | Pass — id issued from persisted sequence; replay keyed by `equipmentOrderKey` returns idempotent replay |
| Acquisition with existing header | `buy_machine` / `lease_machine` | `src/farmbench/tools/registry/machinery.ts` `duplicateEquipmentAcquisition` (lines ~600, ~1006, ~1880) | source-verified | **Finding CH-02** — standard opening fleet already owns `corn_header_8row`, so a second new/used/lease acquisition returns `DUPLICATE_EQUIPMENT` until the opening unit is sold |
| Acquisition reachable | `availableToolsForState` | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified | Pass — `buy_machine`, `sell_machine`, `lease_machine` are phase M/A/E and admitted |

## Trace

`buy_machine` → catalog lookup → tier check → price `purchase_price_cents`
(new) or `used_price_cents` (used) → 7-day `leadTimeDays` and dated
`availableYearIndex/Day` → `equipment` debit / `cash` credit via
`applyEffects` → `buyMachine` appends a unique `machineId` → order marker for
idempotency. `lease_machine` debits month 1 through `leaseMachineCostCents`,
schedules months 2–12, and sets `leased: true` and a 12-month expiry. The
opening header is stamped by `buildStartingState` through `withRecomputedResale`
so its persisted resale is the engine's same-day cash quote, not a raw anchor.

## Defects

- **CH-02 (Medium)** — Standard opening fleet already has the one catalog
  header, so the persona's buy-new / buy-used / lease acquisition path is
  refused `DUPLICATE_EQUIPMENT` until the opening header is sold.

## Runtime status

Not re-probed. No dispatcher or model-provider run was executed.

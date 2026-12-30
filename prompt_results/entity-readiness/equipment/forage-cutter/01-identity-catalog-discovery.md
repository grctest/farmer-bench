# Identity, catalog and discovery.

## Scope

The catalog ID is `forage_cutter`, display name `Forage cutter/mower`: class `mower` T1, 75 hp, 4.6 m, 5.5 ac/h, operations `harvest`, `terminate_cover`, `mow_forage` and `rake_forage`, crop scope `[alfalfa, cover_mix]`, cash price 1200000¢, secondary value 630000¢, lease/hire figure 27000¢, seven-day lead. Verify `parseEquipmentCatalog` loads one entry with those literals, `EQUIPMENT_OPERATIONS` exposes all four, and `machineryToolEntries` publishes them provider-visible. Check no operation is a shadow alias, the crop scope is exact rather than a generic `any`, and the price triplet is consumed as price/residual/lease.

## Evidence class and reference run

- Evidence class: **source-verified** (no runtime probe was run; no operator authorization was given).
- Declared reference configuration if a probe were run: seed `farmbench` (default), difficulty/ruleset `standard`, canonical opening state from `buildStartingState`, horizon 365-day crop year (4 phases/day).

## Verdict for this stage

**Fully functional (source-verified).** The catalog row, schema validation, operation union, provider-visible readout and price triplet all resolve to one `forage_cutter` entry with exact literals.

## Evidence matrix

| Claim | Source symbol / literal | Evidence class | Result |
|---|---|---|---|
| Catalog ID/name/class/literals | `src/farmbench/catalog/data/equipment.json` `forage_cutter` row: `id`, `name` "Forage cutter/mower", `kind` `mower`, `tier` `T1`, `required_power_hp` 75, `working_width_m` 4.6, `acres_per_hour` 5.5, `purchase_price_cents` 1200000, `used_price_cents` 630000, `lease_cents_per_month` 27000, `capabilities` `[harvest,terminate_cover,mow_forage,rake_forage]`, `crop_scope` `[alfalfa,cover_mix]`, `lead_time_days` 7 | source-verified | Matches every literal in the prompt |
| One entry, schema-validated | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#MachineSchema`, `#validateMachine` | source-verified | Duplicate IDs rejected; tractor mount requires `required_power_hp`; single `forage_cutter` row |
| All four operations are registered engine operations | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (`harvest`, `terminate_cover`, `mow_forage`, `rake_forage`) | source-verified | Present exactly once |
| A compatible 75 hp tractor exists | `equipment.json` `utility_tractor_75` (`power_hp` 75), `#assertNoOrphanImplements` | source-verified | Catalog load cannot pass without a >=75 hp tractor |
| Every operation has an equipment chain | `#assertOperationCoverage` | source-verified | Coverage check passes for all 21 operations |
| Provider-visible discovery | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` → `get_machinery_status` `equipmentCatalog` (`equipmentId`, `name`, `kind`, `tier`, `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `cropScope`, `powerRequirementHp`, `workingWidthM`, `workingSpeedKph`, `acresPerHour`, `capabilities`) via `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#exportToolSchemas` / `#providerVisibleTools` | source-verified | Listed to provider on day 0 with all fields |
| No shadow alias | `capabilities` are literal op names; `src/farmbench/engine/machinery.ts#checkMachineConfigure` and `src/farmbench/engine/scheduler/machine-capability.ts` match `implementCapabilities.includes(operation)` directly | source-verified | No alias layer |
| Crop scope exact, not `any` | `crop_scope: ["alfalfa","cover_mix"]` typed by `CropIdSchema`, loader validates crop ids (`src/farmbench/catalog/loader.ts`) | source-verified | Non-empty exact set; unknown crops rejected at load |
| Price triplet consumed | `buy_machine` uses `purchase_price_cents` / `used_price_cents`; `lease_machine` uses `lease_cents_per_month`; used resale basis sets `fullConditionBasisCents = equipment.purchase_price_cents` | source-verified | price / residual(or used) / lease all read from catalog |

## Full trace

- Public tool/action: `get_machinery_status` (`domain: machinery`, `action: status`, `phase: *`), read-only; schemas exported via `exportToolSchemas` (closed fallback schema).
- Registration: `machineryToolEntries` concatenated in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` order 43).
- Availability predicate: `availableToolsForState`; status is read-only and available in every phase.
- Handler: `get_machinery_status` invoke builds `equipmentCatalog` from `context.catalog.equipment.machines`.
- Engine mutation: none (read-only).
- Persisted state / invariants: catalog is loaded bundle data, validated at load; no mutation.
- Observation/alert: not required for readout; the mower appears in `machinery.machines` once acquired.
- Ledger/NAV: none in this stage.

## Notes

- `get_machinery_status` reports `catalogResaleAnchorCents` from `starting_fleet`; `forage_cutter` is not in `starting_fleet`, so the anchor is `null` — the live resale mark is the persisted `resaleValueCents`, which is correct.
- `working_speed_kph` is `null` on the mower; `travelSpeedKphFor` falls back to `FALLBACK_TRAVEL_SPEED_KMH` (8), matching the prompt's 8 kph travel expectation.

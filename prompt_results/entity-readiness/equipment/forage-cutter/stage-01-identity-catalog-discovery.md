# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:717-742` — one `forage_cutter`: "Forage cutter/mower", kind `mower`, T1, tractor mount, 75 hp, 4.6 m, `acres_per_hour` 5.5, purchase 1200000, used 630000, lease 27000, `capabilities: ["harvest","terminate_cover","mow_forage","rake_forage"]`, `crop_scope: ["alfalfa","cover_mix"]`, lead 7. |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`; `mower` kind at `equipment.ts:51`. |
| Operations | All four are members of `#EQUIPMENT_OPERATIONS` (`equipment.ts:16-24`); coverage assertion passes. |
| Crop scope | `crop_scope` is the exact two-id list, validated against `CropIdSchema`; not `any`. |
| Exposed surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; forage work orders via `manage_forage` (`registry-work-order-forage.ts`) and `start_work_order`. |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` / `#providerVisibleTools`; no placeholder. |
| Shadow alias check | Each operation resolves to its own work-order path (`mow_forage`/`rake_forage`/`bale_forage` effect kind `forage_field`; `terminate_cover` its own builder; `harvest` the crop path). |
| Persisted state | Ids from `nextMachineId`; caller ids echoed. |
| Observation | `get_machinery_status` catalog row. |
| Ledger / NAV | None here. |
| Evidence class | source-verified. |

## Assessment

One row with the expected literals, four live operations and an exact crop
scope. The price triplet is consumed as purchase / used / lease.

## Gaps

None.

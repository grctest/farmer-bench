# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

Trace: `parseEquipmentCatalog` (`src/farmbench/catalog/equipment.ts:191`) →
`TOOL_REGISTRY`/`providerVisibleTools` (`src/farmbench/tools/registry.ts:986`) →
`get_machinery_status` `equipmentCatalog` projection
(`src/farmbench/tools/registry/machinery.ts:690-712`) → `buy_machine` reads the
same row.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| One `roller` entry, name `Roller` | `src/farmbench/catalog/data/equipment.json`; duplicate-id guard `equipment.ts:197-204` | Exactly one | source-verified |
| Class `roller`, T1, 75 hp, 6.1 m, `roll` | row `kind/tier/required_power_hp/working_width_m/capabilities`; `EQUIPMENT_OPERATIONS` `equipment.ts:8` | Matches; `roll` is a real operation, not a stub | source-verified |
| Cash 700,000¢, secondary 367,500¢, lease/hire 15,750¢ | row `purchase_price_cents`/`used_price_cents`/`lease_cents_per_month` | Matches (367,500 = 52.5% of new) | source-verified |
| Zero-day lead | row `lead_time_days:0`; `equipmentLeadTimeDays` `src/farmbench/engine/machinery.ts:705-722` | Immediate | source-verified |
| Machinery status names the implement | `get_machinery_status` projects `equipmentId`, `kind`, `tier`, width, speed, ac/h, prices, capabilities (`machinery.ts:690-712`) | Yes, not collapsed into an alias | source-verified |
| Prices are consumed, not inert | purchase `machinery.ts:907-911`; used `906-911`; lease `leaseMachineCostCents` `src/farmbench/engine/equipment-acquisition.ts:107` | Yes | source-verified |
| No second entry / shadow registration | duplicate-id guard; registry scan | No duplicate tool name | source-verified |
| T1/75 hp not silently upgraded | catalog row is the authority in `capacityResourcesForState` and `machineCapabilityVerdict` | Yes | source-verified |

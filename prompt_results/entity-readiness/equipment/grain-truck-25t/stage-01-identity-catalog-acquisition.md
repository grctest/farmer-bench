# Stage 1 — Identity, catalog and acquisition (grain truck)

Catalog identity, the three prices and the 7 days lead are read from `equipment.json:250-275` and enforced by the buy/lease handlers. This stage is source-verified; no dispatcher call was made.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Registry entry unique | source-verified | `tools/registry.ts:578-644` builds `TOOL_REGISTRY` and throws on duplicate tool names; the entity is reached through the single `machineryToolEntries` (`tools/registry/machinery.ts:690`) / domain entries named in this audit. |
| Provider visibility | source-verified | `tools/registry.ts:736-738` `providerVisibleTools()` filters only `placeholder===true`; the machinery tools used here carry no placeholder flag. |
| Exported schema | source-verified | `tools/registry.ts:802-840` `exportToolSchemas()` emits a closed schema for every provider-visible tool; generated schemas use `validationSchemaFor(domain)` at `:600-629`. |
| Availability predicate | source-verified | `engine/active-domains.ts:11-22` activates `machinery` whenever `state.machinery.machines.length>0`; `tools/registry.ts:714-731` `availableToolsForState` applies phase, `available`, and prerequisite-domain filters. |
| State/invariants | source-verified | `engine/tick.ts:80-105` calls `assertStateInvariants` after each tick; machine resale/purchase bounds at `engine/state/invariants.ts:1271-1279`. |
| Settlement/scoring | source-verified | `engine/scoring.ts:549-550,661` includes every machine's `resaleValueCents` in NAV; `engine/ledger.ts#postLedgerEntry` posts cash once. |
| Catalog identity + prices | source-verified | `equipment.json:250-275` publishes `grain_truck_25t` with `4,000,000¢ new / 2,100,000¢ used / 90,000¢ lease`, lead `7 days`, capabilities `haul, unload_grain, transport_machine`, tier T1 truck. |
| Loader parse/validation | source-verified | `catalog/equipment.ts:169-210` `parseEquipmentCatalog` validates the TypeBox `MachineSchema` (`:88-138`), rejects duplicate IDs (`:184-188`) and calls `validateMachine` (`:213-245`); `stalls`/`milk_capacity_l`/`implement_weight_kg` are optional typed fields (`:119-129`). |
| Operations catalog | source-verified | `catalog/equipment.ts:8-30` `EQUIPMENT_OPERATIONS` includes 'haul', 'unload_grain', 'transport_machine'; every capability resolves once. |
| Buy handler | source-verified | `tools/registry/machinery.ts:870-1344` resolves the catalog row, checks tier qualification (`:886-898`), used availability (`:901-909`), cash (`:1176-1182`), mints at condition 58/2000 h for used (`:1192-1222`) and posts `equipment`/`cash` once (`:1284-1304`). |
| Lease handler | source-verified | `tools/registry/machinery.ts:1707-1960` prices from `leaseMachineCostCents` (`:1762-1765`), schedules months 2-12 (`:1854-1874`) and stamps `leased:true`/resale 0 (`:1880-1892`). |
| Starting fleet | committed-artifact | `equipment.json:1031-1035` seeds `grain_truck_25t` at condition 60 / 6500 h / 2,200,000¢ resale; `engine/scenario.ts:389-416` derives `fullConditionValueCents = anchor*100/60` and a 300 L tank. |
| Used mint | source-verified | `tools/registry/machinery.ts:1192-1222` mints used units at `USED_MACHINE_CONDITION=58` (`engine/machinery.ts:512`) and 2000 h with the engine sale-quote basis, distinct from any starting instance. |

## Complete trace

- **Exposed** — one catalog row; `get_machinery_status` (`machinery.ts:694-860`) publishes catalog `leadTimeDays`/prices/capabilities.
- **Reachable** — phase M/A/E; `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`) gates T2/T3; duplicate and horizon guards at `machinery.ts:983-1015`.
- **Executed** — handler posts through `applyEffects` and `buyMachine`/`sellMachine` (`equipment-acquisition.ts:53-104`).
- **Effective** — machine enters `state.machinery.machines`; `engine/scoring.ts:549-550` counts its resale in NAV.
- **Observable** — lead time, prices, used flag and `delivered` echoed in tool data; `get_machinery_status` shows `availableDay`/`delivered`.
- **Settled** — balanced `equipment`/`cash` posting; idempotent replay marker at `machinery.ts:941-982`.
- **Repeatable** — one order per day guarded by `equipmentOrderKey`; a repeat returns `idempotentReplay:true`.
- **Gap** — a bought truck has no catalog-derived tank stamp (`tools/registry/machinery.ts:1188-1283`); see truck-tank.

## Stage verdict: **Partially functional**

Applicable findings: truck-tank, config-obs.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.

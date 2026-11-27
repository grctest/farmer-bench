# Stage 1 — Identity, catalog and discovery

**Status: Fully functional (source-verified).** The catalog publishes exactly one
`stone_picker` entry and it reaches the provider-visible registry through a single
registration. Caveat: the `acres_per_hour: 3` literal is a catalog/reporting value
and is **not** consumed by the live work-order rate path (see SP-01, stage 3).

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Exactly one catalog entry, id `stone_picker`, name `Stone picker` | committed-artifact + source-verified | `src/farmbench/catalog/data/equipment.json` (`machines[]`); `parseEquipmentCatalog` duplicate-ID guard at `src/farmbench/catalog/equipment.ts:170-177` | pass (one match; duplicate ID throws) |
| Class `stone_picker`, `tier: T1`, `required_power_hp: 75`, `working_width_m: 2.4` | committed-artifact | `catalog/data/equipment.json` `stone_picker` record; `EquipmentKindSchema` at `equipment.ts:38-56`, `MachineSchema` at `equipment.ts:87-125` | pass |
| Sole capability `stone_pick` | committed-artifact + source-verified | `equipment.json` capabilities array; `EQUIPMENT_OPERATIONS` at `equipment.ts:8-29` (`'stone_pick'` at line 21); `assertOperationCoverage` at `equipment.ts:244-266` | pass |
| Price triplet 1,500,000 / 787,500 / 33,750¢, lead 0 | committed-artifact | `equipment.json` `purchase_price_cents`, `used_price_cents`, `lease_cents_per_month`, `lead_time_days` | pass |
| `providerVisibleTools` exposes machinery tools; no placeholder/shadow | source-verified | `tools/registry.ts:519-522`; `TOOL_REGISTRY` name-uniqueness assertion `tools/registry.ts:431-441`; single spread `...machineryToolEntries` at `tools/registry.ts:169` | pass |
| `acres_per_hour: 3` reaches work-order rate | source-verified | only live readers of `acres_per_hour`: `catalog/economics.ts:148-163` (plant/harvest reporting); `tools/registry-work-orders.ts:316-326` uses caller args | **fail (SP-01)** |

## Full trace

- **Public tool/action + exact schema.** No tool is named after the picker. Discovery is
  through `get_machinery_status` (`machinery.ts:180-305`, generated schema key set in
  `tools/input-schema-fallbacks.json` includes `machine_id`, `equipmentId` is not a
  setter), `buy_machine`/`lease_machine` with `equipmentId` alias `equipment_id`
  (`registry-types.ts:243`, fallback schema includes both), and `start_work_order`
  with `operation: 'stone_pick'` (`WORK_ORDER_OPERATIONS` at
  `scheduler/work-orders.ts:28`; schema includes `operation`, `fieldId`,
  `implementWidthM`, `speedKmh`).
- **Registration / availability predicate.** `machineryToolEntries` at
  `tools/registry/machinery.ts:180` (order 43-73), spread once into `TOOL_REGISTRY`
  at `tools/registry.ts:169`; `TOOL_BY_NAME` throws on duplicate names at
  `registry.ts:431-441`. `providerVisibleTools()` filters only `placeholder === true`
  (`registry.ts:520-522`); machinery entries set no placeholder. `availableToolsForState`
  applies phase + domain/state predicates (`registry.ts:498-517`); machinery entries
  declare `phase: 'M/A/E'` except `get_machinery_status` (`'*'`).
- **Handler.** `buy_machine.invoke` resolves `equipmentId` from
  `context.catalog.equipment.machines` (`machinery.ts:315-330`); `lease_machine.invoke`
  at `machinery.ts:689-704`. Neither handler hard-codes picker literals — all figures
  come from the catalog row.
- **Engine mutation.** Purchase appends a `MachineState` with `equipmentId: stone_picker`
  and posts equipment/cash ledger legs (`machinery.ts:430-483`); `buyMachine` records
  purchase basis (`equipment-acquisition.ts:17-44`).
- **Scheduler / Night caller.** n/a for catalog identity; the catalog view is injected
  into `createMachinerySystem` (`systems.ts:192-193`) and the scheduler
  (`systems.ts:166-174`) so fuel rate and capability gates read the same row.
- **Persisted state + invariants.** `machine.equipmentId` is the only catalog link;
  `assertUnique` on `machinery.machines[].machineId` (`state/invariants.ts:794-797`),
  `assertUnique(boundMachineIds(...))` at `invariants.ts:842`; `assertNonNegative`
  covers resale/purchase basis (`invariants.ts:896-904`).
- **Observation / alert.** `get_machinery_status` reports `equipmentId`, condition,
  hours, service countdown, resale/full-condition basis
  (`tools/registry/machinery.ts:239-300`).
- **Ledger / NAV settlement.** purchase debits `equipment`, credits `cash`
  (`machinery.ts:463-480`); NAV sums `machine.resaleValueCents`
  (`scoring.ts:461-462`).
- **Exact source symbols.** `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`,
  `#MachineSchema`, `#assertOperationCoverage`; `catalog/data/equipment.json`;
  `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#TOOL_BY_NAME`;
  `tools/registry/machinery.ts#machineryToolEntries`.
- **Evidence class.** source-verified + committed-artifact for the catalog row; no
  runtime probe.
